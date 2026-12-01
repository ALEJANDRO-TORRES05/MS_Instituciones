
const jwt = require('jsonwebtoken');
const Usuario = require('../modelos/usuario');

async function autenticar(req, res, next) {
    const encabezado = req.headers.authorization;

    if (!encabezado || !encabezado.startsWith('Bearer ')) {
        return res.status(401).json({
            mensaje: 'Autenticacion requerida'
        });
    }

    const token = encabezado.slice(7).trim();

    let datos;

    try {
        datos = jwt.verify(
            token,
            process.env.JWT_SECRETO,
            {
                algorithms: ['HS256'],
                issuer: 'MS-Instituciones',
                audience: 'CRM-B2G'
            }
        );
    } catch (error) {
        return res.status(401).json({
            mensaje: 'Token invalido o expirado'
        });
    }

    try {
        const usuario = await Usuario.buscarPorId(
            datos.id_usuario
        );

        if (!usuario || Number(usuario.estado) !== 1) {
            return res.status(401).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        req.usuario = usuario;

        next();

    } catch (error) {
        next(error);
    }
}

function autorizar(...roles) {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                mensaje: 'Autenticacion requerida'
            });
        }

        if (!roles.includes(req.usuario.rol)) {
            return res.status(403).json({
                mensaje: 'No tiene permisos para esta operacion'
            });
        }

        next();
    };
}

module.exports = {
    autenticar,
    autorizar
};
