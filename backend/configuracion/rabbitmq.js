
const amqp = require('amqplib');

let conexionRabbit = null;
let canalRabbit = null;
let conexionEnCurso = null;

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

async function obtenerCanal() {
    if (canalRabbit) return canalRabbit;

    if (conexionEnCurso) return conexionEnCurso;

    conexionEnCurso = (async () => {
        const { url, intercambio } = obtenerConfiguracion();

        const nuevaConexion = await amqp.connect(url);

        nuevaConexion.on('error', error => {
            console.error('RabbitMQ:', error.message);
        });

        nuevaConexion.on('close', () => {
            if (conexionRabbit === nuevaConexion) {
                conexionRabbit = null;
                canalRabbit = null;
            }
        });

        const nuevoCanal =
            await nuevaConexion.createConfirmChannel();

        await nuevoCanal.assertExchange(
            intercambio,
            'topic',
            { durable: true }
        );

        nuevoCanal.on('error', error => {
            console.error('Canal RabbitMQ:', error.message);
        });

        nuevoCanal.on('close', () => {
            if (canalRabbit === nuevoCanal) {
                canalRabbit = null;
            }
        });

        conexionRabbit = nuevaConexion;
        canalRabbit = nuevoCanal;

        console.log(
            `RabbitMQ conectado. Exchange: ${intercambio}`
        );

        return canalRabbit;
    })();

    try {
        return await conexionEnCurso;
    } finally {
        conexionEnCurso = null;
    }
}

function obtenerNombreIntercambio() {
    return process.env.RABBITMQ_INTERCAMBIO ||
        'crm.instituciones';
}

async function cerrarConexion() {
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
}

module.exports = {
    obtenerCanal,
    obtenerNombreIntercambio,
    cerrarConexion
};
