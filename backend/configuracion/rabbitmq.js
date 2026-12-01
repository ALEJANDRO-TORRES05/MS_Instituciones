
const amqp = require('amqplib');

let conexionRabbit = null;
let canalRabbit = null;
let conexionEnCurso = null;
let temporizadorReconexion = null;

let reconexionHabilitada = true;
let retrasoReconexion = 1000;

const RETRASO_MAXIMO = 30000;

// Obtener configuración de RabbitMQ
function obtenerConfiguracion() {
    const url = process.env.RABBITMQ_URL;

    const intercambio =
        process.env.RABBITMQ_INTERCAMBIO || 'crm.instituciones';

    if (!url) {
        throw new Error(
            'No se ha configurado RABBITMQ_URL en el archivo .env'
        );
    }

    return { url, intercambio };
}

// Programar reconexión automática
function programarReconexion() {
    if (!reconexionHabilitada || temporizadorReconexion) {
        return;
    }

    const retraso = retrasoReconexion;

    retrasoReconexion = Math.min(
        retrasoReconexion * 2,
        RETRASO_MAXIMO
    );

    console.warn(
        `Reintentando conexión con RabbitMQ en ${retraso / 1000} segundos...`
    );

    temporizadorReconexion = setTimeout(async () => {
        temporizadorReconexion = null;

        try {
            await obtenerCanal();

            console.log(
                'Reconexión automática con RabbitMQ exitosa.'
            );

        } catch (error) {
            console.error(
                'Error al reconectar con RabbitMQ:',
                error.message
            );

            programarReconexion();
        }
    }, retraso);

    if (typeof temporizadorReconexion.unref === 'function') {
        temporizadorReconexion.unref();
    }
}

// Gestionar pérdida de conexión o canal
function manejarDesconexion(conexion, canal = null) {
    const esConexionActual =
        conexionRabbit === conexion;

    const esCanalActual =
        canal !== null && canalRabbit === canal;

    if (!esConexionActual && !esCanalActual) {
        return;
    }

    console.warn(
        'Se perdió la conexión con RabbitMQ.'
    );

    conexionRabbit = null;
    canalRabbit = null;

    if (!esConexionActual && conexion) {
        conexion.close().catch(() => {});
    }

    programarReconexion();
}

// Crear conexión y canal de confirmación
async function crearConexion() {
    const { url, intercambio } = obtenerConfiguracion();

    let nuevaConexion = null;
    let nuevoCanal = null;

    try {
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

        nuevaConexion.on('blocked', razon => {
            console.warn(
                'RabbitMQ bloqueó la conexión:',
                razon
            );
        });

        nuevaConexion.on('unblocked', () => {
            console.log(
                'RabbitMQ desbloqueó la conexión.'
            );
        });

        nuevoCanal =
            await nuevaConexion.createConfirmChannel();

        nuevoCanal.on('error', error => {
            console.error(
                'Error en canal RabbitMQ:',
                error.message
            );
        });

        nuevoCanal.on('close', () => {
            manejarDesconexion(
                nuevaConexion,
                nuevoCanal
            );
        });

        await nuevoCanal.assertExchange(
            intercambio,
            'topic',
            {
                durable: true
            }
        );

        conexionRabbit = nuevaConexion;
        canalRabbit = nuevoCanal;

        retrasoReconexion = 1000;

        console.log(
            `RabbitMQ conectado. Exchange: ${intercambio}`
        );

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
}

// Obtener canal disponible
async function obtenerCanal() {
    reconexionHabilitada = true;

    if (temporizadorReconexion) {
        clearTimeout(temporizadorReconexion);
        temporizadorReconexion = null;
    }

    if (canalRabbit) {
        return canalRabbit;
    }

    if (conexionEnCurso) {
        return conexionEnCurso;
    }

    conexionEnCurso = crearConexion();

    try {
        return await conexionEnCurso;

    } finally {
        conexionEnCurso = null;
    }
}

// Obtener nombre del intercambio
function obtenerNombreIntercambio() {
    return process.env.RABBITMQ_INTERCAMBIO ||
        'crm.instituciones';
}

// Cerrar conexión de forma segura
async function cerrarConexion() {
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
        } catch (_) {
            // El canal puede estar cerrado.
        }
    }

    if (conexion) {
        try {
            await conexion.close();
        } catch (_) {
            // La conexión puede estar cerrada.
        }
    }

    console.log(
        'Conexión con RabbitMQ cerrada correctamente.'
    );
}

module.exports = {
    obtenerCanal,
    obtenerNombreIntercambio,
    cerrarConexion
};
