
function rutaNoEncontrada(req, res) {
    res.status(404).json({
        mensaje: 'Recurso no encontrado'
    });
}

function manejarError(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            mensaje: 'Ya existe un registro con esos datos'
        });
    }

    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({
            mensaje: 'El registro relacionado no existe'
        });
    }

    if (error.code === 'ER_DATA_TOO_LONG') {
        return res.status(400).json({
            mensaje: 'Uno de los campos supera la longitud permitida'
        });
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            mensaje: 'El formato JSON no es valido'
        });
    }

    if (error.type === 'entity.too.large') {
        return res.status(413).json({
            mensaje: 'La solicitud supera el tamano permitido'
        });
    }

    if (
        Number.isInteger(error.status) &&
        error.status >= 400 &&
        error.status < 500
    ) {
        return res.status(error.status).json({
            mensaje: error.message
        });
    }

    console.error(
        'Error interno:',
        error.code || error.name
    );

    return res.status(500).json({
        mensaje: 'Error interno del servidor'
    });
}

module.exports = {
    rutaNoEncontrada,
    manejarError
};
