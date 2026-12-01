
const express = require('express');

const Controlador = require('../controladores/autenticacion');

const {
    autenticar
} = require('../intermediarios/autenticacion');

const {
    validar,
    validarLogin
} = require('../intermediarios/validaciones');

const router = express.Router();

router.post(
    '/login',
    validarLogin,
    validar,
    Controlador.iniciarSesion
);

router.get(
    '/perfil',
    autenticar,
    Controlador.obtenerPerfil
);

module.exports = router;
