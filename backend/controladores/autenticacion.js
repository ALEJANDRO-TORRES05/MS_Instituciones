
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../modelos/usuario');

async function iniciarSesion(req, res, next) {
    try {
        const { usuario, contrasena } = req.body;

        const registro = await Usuario.buscarPorUsuario(
            usuario
        );

        if (!registro || Number(registro.estado) !== 1) {
            return res.status(401).json({
                mensaje: 'Usuario o contrasena incorrectos'
            });
        }

        const contrasenaValida = await bcrypt.compare(
            contrasena,
            registro.contrasena
        );

        if (!contrasenaValida) {
            return res.status(401).json({
                mensaje: 'Usuario o contrasena incorrectos'
            });
        }

        const token = jwt.sign(
            {
                id_usuario: registro.id_usuario
            },
            process.env.JWT_SECRETO,
            {
                algorithm: 'HS256',
                expiresIn: process.env.JWT_EXPIRACION || '8h',
                issuer: 'MS-Instituciones',
                audience: 'CRM-B2G'
            }
        );

        return res.json({
            mensaje: 'Sesion iniciada correctamente',
            token,
            usuario: {
                id_usuario: registro.id_usuario,
                nombre: registro.nombre,
                usuario: registro.usuario,
                correo: registro.correo,
                rol: registro.rol
            }
        });

    } catch (error) {
        next(error);
    }
}

function obtenerPerfil(req, res) {
    return res.json({
        usuario: req.usuario
    });
}

module.exports = {
    iniciarSesion,
    obtenerPerfil
};
