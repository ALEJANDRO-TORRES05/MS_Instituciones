
const amqp = require('amqplib');

let conexionRabbit = null;
let canalRabbit = null;
let inicioEnCurso = null;
let temporizadorReconexion = null;

let reconexionHabilitada = true;
let retrasoReconexion = 1000;

const RETRASO_MAXIMO = 30000;

const COLAS = [
    {
        nombre: 'crm.instituciones.activa',
        clave: 'institucion.activa',
        descripcion: 'Instituciones activas'
    },
    {
        nombre: 'crm.instituciones.contactos',
        clave: 'contacto.cambiado',
        descripcion: 'Cambios de contacto'
    }
];

// Obtener configuración
function obtenerConfiguracion() {
    const url = process.env.RABBITMQ_URL;

    const intercambio =
        process.env.RABBITMQ_INTERCAMBIO ||
        'crm.instituciones';

    if (!url) {
        throw new Error(
            'No se ha configurado RABBITMQ_URL en .env'
        );
    }

    return { url, intercambio };
}

// Procesar mensajes recibidos
function procesarMensaje(mensaje, cola, canal) {
    if (!mensaje) return;

    try {
        const contenido = JSON.parse(
            mensaje.content.toString('utf8')
        );

        console.log('\n================================');
        console.log('EVENTO RECIBIDO EN RABBITMQ');
        console.log('================================');

        console.log('Cola:', cola.nombre);
        console.log('Descripción:', cola.descripcion);
        console.log('Tipo:', mensaje.properties.type);
        console.log(
            'Identificador:',
            mensaje.properties.messageId
        );

        console.log('Contenido:', contenido);

        console.log('Evento procesado correctamente.');
        console.log('================================\n');

        // Confirmar recepción del mensaje
        canal.ack(mensaje);

    } catch (error) {
        console.error(
            'Error procesando mensaje:',
            error.message
        );

        try {
            // Rechazar mensaje inválido sin reencolarlo
            canal.nack(mensaje, false, false);
        } catch (errorAck) {
            console.error(
                'No fue posible rechazar el mensaje:',
                errorAck.message
            );
        }
    }
}

// Programar reconexión automática
function programarReconexion() {
    if (
        !reconexionHabilitada ||
        temporizadorReconexion
    ) {
        return;
    }

    const retraso = retrasoReconexion;

    retrasoReconexion = Math.min(
        retrasoReconexion * 2,
        RETRASO_MAXIMO
    );

    console.warn(
        `Nueva conexión con RabbitMQ en ${retraso / 1000} segundos...`
    );

    temporizadorReconexion = setTimeout(async () => {
        temporizadorReconexion = null;

        try {
            await iniciarConsumidores();

            console.log(
                'Consumidores recuperados correctamente.'
            );

        } catch (error) {
            console.error(
                'Error al recuperar consumidores:',
                error.message
            );

            programarReconexion();
        }

    }, retraso);

    if (
        typeof temporizadorReconexion.unref === 'function'
    ) {
        temporizadorReconexion.unref();
    }
}

// Gestionar pérdida de conexión
function manejarDesconexion(conexion, canal = null) {
    const esConexionActual =
        conexionRabbit === conexion;

    const esCanalActual =
        canal !== null && canalRabbit === canal;

    if (!esConexionActual && !esCanalActual) {
        return;
    }

    console.warn(
        'Se perdió la conexión de los consumidores RabbitMQ.'
    );

    conexionRabbit = null;
    canalRabbit = null;

    // Cerrar la conexión anterior si falló solamente el canal
    if (!esConexionActual && conexion) {
        conexion.close().catch(() => {});
    }

    programarReconexion();
}

// Configurar colas, bindings y consumidores
async function configurarConsumidores(conexion, canal) {
    const { intercambio } = obtenerConfiguracion();

    // Declarar intercambio
    await canal.assertExchange(
        intercambio,
        'topic',
        { durable: true }
    );

    // Limitar mensajes simultáneos
    await canal.prefetch(10);

    // Configurar todas las colas
    for (const cola of COLAS) {
        await canal.assertQueue(
            cola.nombre,
            { durable: true }
        );

        await canal.bindQueue(
            cola.nombre,
            intercambio,
            cola.clave
        );

        await canal.consume(
            cola.nombre,
            mensaje => {
                procesarMensaje(
                    mensaje,
                    cola,
                    canal
                );
            },
            {
                noAck: false
            }
        );

        console.log(
            `Consumidor iniciado: ${cola.nombre}`
        );

        console.log(
            `Routing key: ${cola.clave}`
        );
    }

    conexionRabbit = conexion;
    canalRabbit = canal;

    console.log(
        'Consumidores RabbitMQ iniciados correctamente.'
    );

    console.log(
        `Exchange: ${intercambio}`
    );

    console.log(
        'Total de colas activas:',
        COLAS.length
    );
}

// Crear conexión y consumidores
async function iniciarConsumidores() {
    reconexionHabilitada = true;

    if (temporizadorReconexion) {
        clearTimeout(temporizadorReconexion);
        temporizadorReconexion = null;
    }

    if (canalRabbit) {
        return canalRabbit;
    }

    if (inicioEnCurso) {
        return inicioEnCurso;
    }

    inicioEnCurso = (async () => {
        const { url } = obtenerConfiguracion();

        let nuevaConexion = null;
        let nuevoCanal = null;

        try {
            console.log(
                'Conectando consumidores con RabbitMQ...'
            );

            nuevaConexion = await amqp.connect(url);

            nuevaConexion.on('error', error => {
                console.error(
                    'Error de conexión RabbitMQ:',
                    error.message
                );
            });

            nuevaConexion.on('close', () => {
                manejarDesconexion(nuevaConexion);
            });

            nuevoCanal =
                await nuevaConexion.createChannel();

            nuevoCanal.on('error', error => {
                console.error(
                    'Error del canal consumidor:',
                    error.message
                );
            });

            nuevoCanal.on('close', () => {
                manejarDesconexion(
                    nuevaConexion,
                    nuevoCanal
                );
            });

            await configurarConsumidores(
                nuevaConexion,
                nuevoCanal
            );

            retrasoReconexion = 1000;

            return nuevoCanal;

        } catch (error) {
            if (nuevoCanal) {
                try {
                    await nuevoCanal.close();
                } catch (_) {}
            }

            if (nuevaConexion) {
                try {
                    await nuevaConexion.close();
                } catch (_) {}
            }

            throw error;
        }
    })();

    try {
        return await inicioEnCurso;

    } finally {
        inicioEnCurso = null;
    }
}

// Detener consumidores
async function detenerConsumidores() {
    reconexionHabilitada = false;

    if (temporizadorReconexion) {
        clearTimeout(temporizadorReconexion);
        temporizadorReconexion = null;
    }

    const canal = canalRabbit;
    const conexion = conexionRabbit;

    canalRabbit = null;
    conexionRabbit = null;

    if (canal) {
        try {
            await canal.close();

        } catch (error) {
            console.warn(
                'No se pudo cerrar el canal:',
                error.message
            );
        }
    }

    if (conexion) {
        try {
            await conexion.close();

        } catch (error) {
            console.warn(
                'No se pudo cerrar la conexión:',
                error.message
            );
        }
    }

    console.log(
        'Consumidores RabbitMQ detenidos correctamente.'
    );
}

module.exports = {
    iniciarConsumidores,
    detenerConsumidores
};
