
const express = require('express');

const Controlador = require('../controladores/eventos');

const {
    autenticar,
    autorizar
} = require('../intermediarios/autenticacion');

const router = express.Router();

router.use(autenticar);

router.use(
    autorizar(
        'Administrador',
        'Servicio'
    )
);

router.get(
    '/',
    Controlador.listar
);

router.get(
    '/estadisticas',
    Controlador.obtenerEstadisticas
);

module.exports = router;
