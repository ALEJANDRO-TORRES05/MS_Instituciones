
const Evento = require('../modelos/evento');

async function listar(req, res, next) {
    try {
        const { estado, tipo } = req.query;

        const estadosPermitidos = [
            'Pendiente',
            'Publicado',
            'Error'
        ];

        const tiposPermitidos = [
            'INSTITUCION_ACTIVA',
            'CONTACTO_CAMBIADO'
        ];

        if (
            estado !== undefined &&
            !estadosPermitidos.includes(estado)
        ) {
            return res.status(400).json({
                mensaje: 'Estado de evento no valido'
            });
        }

        if (
            tipo !== undefined &&
            !tiposPermitidos.includes(tipo)
        ) {
            return res.status(400).json({
                mensaje: 'Tipo de evento no valido'
            });
        }

        const eventos = await Evento.listar({
            estado,
            tipo
        });

        return res.json({
            mensaje: eventos.length
                ? 'Eventos consultados correctamente'
                : 'No se encontraron eventos',
            eventos
        });

    } catch (error) {
        next(error);
    }
}

async function obtenerEstadisticas(req, res, next) {
    try {
        const estadisticas =
            await Evento.obtenerEstadisticas();

        return res.json({
            estadisticas
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    listar,
    obtenerEstadisticas
};
