
const Evento = require('../modelos/evento');
const RabbitMQ = require('../configuracion/rabbitmq');

const INTERVALO_PUBLICACION = 5000;
const TAMANO_LOTE = 20;

let temporizador = null;
let procesando = false;

// Obtener clave de enrutamiento según el evento
function obtenerClaveEnrutamiento(tipoEvento) {
    const claves = {
        INSTITUCION_ACTIVA: 'institucion.activa',
        CONTACTO_CAMBIADO: 'contacto.cambiado'
    };

    return claves[tipoEvento] || null;
}

// Interpretar contenido del evento
function interpretarContenido(contenido) {
    if (typeof contenido === 'string') {
        return JSON.parse(contenido);
    }

    return contenido;
}

// Publicar evento en RabbitMQ
async function publicarEvento(evento) {
    const canal = await RabbitMQ.obtenerCanal();

    const contenido = interpretarContenido(evento.contenido);
    const clave = obtenerClaveEnrutamiento(evento.tipo_evento);

    if (!clave) {
        throw new Error(
            `Tipo de evento no soportado: ${evento.tipo_evento}`
        );
    }

    const mensaje = Buffer.from(
        JSON.stringify(contenido)
    );

    await new Promise((resolve, reject) => {
        canal.publish(
            RabbitMQ.obtenerNombreIntercambio(),
            clave,
            mensaje,
            {
                persistent: true,
                contentType: 'application/json',
                contentEncoding: 'utf-8',
                messageId: evento.identificador,
                type: clave,
                timestamp: Date.now()
            },
            error => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            }
        );
    });
}

// Procesar eventos pendientes
async function procesarPendientes() {
    if (procesando) return;

    procesando = true;

    try {
        const pendientes = await Evento.obtenerPendientes(
            TAMANO_LOTE
        );

        for (const evento of pendientes) {
            try {
                await publicarEvento(evento);

                await Evento.marcarPublicado(
                    evento.id_evento
                );

                console.log(
                    `Evento publicado: ${evento.tipo_evento} (${evento.identificador})`
                );

            } catch (error) {
                await Evento.marcarError(
                    evento.id_evento,
                    error.message
                );

                console.warn(
                    `No se pudo publicar el evento ${evento.identificador}: ${error.message}`
                );

                // Reintentar en el siguiente ciclo
                break;
            }
        }

    } catch (error) {
        console.warn(
            'No fue posible procesar la cola de eventos:',
            error.message
        );

    } finally {
        procesando = false;
    }
}

// Iniciar publicador automático
function iniciarPublicador() {
    if (temporizador) return;

    procesarPendientes();

    temporizador = setInterval(
        procesarPendientes,
        INTERVALO_PUBLICACION
    );

    if (typeof temporizador.unref === 'function') {
        temporizador.unref();
    }

    console.log('Publicador de eventos iniciado.');
}

// Detener publicador
async function detenerPublicador() {
    if (temporizador) {
        clearInterval(temporizador);
        temporizador = null;
    }

    await RabbitMQ.cerrarConexion();
}

module.exports = {
    iniciarPublicador,
    procesarPendientes,
    detenerPublicador
};
