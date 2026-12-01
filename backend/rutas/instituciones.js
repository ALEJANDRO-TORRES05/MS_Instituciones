
const express = require('express');

const Controlador = require('../controladores/instituciones');

const {
    autenticar,
    autorizar
} = require('../intermediarios/autenticacion');

const {
    validar,
    validarId,
    validarInstitucion,
    validarFiltros
} = require('../intermediarios/validaciones');

const router = express.Router();

router.use(autenticar);

const consultar = autorizar(
    'Administrador',
    'Ejecutivo',
    'Consulta',
    'Servicio'
);

const gestionar = autorizar(
    'Administrador',
    'Ejecutivo'
);

router.get(
    '/',
    consultar,
    validarFiltros,
    validar,
    Controlador.listar
);

router.get(
    '/estadisticas',
    consultar,
    Controlador.obtenerEstadisticas
);

router.get(
    '/filtros',
    consultar,
    Controlador.obtenerFiltros
);

router.post(
    '/',
    gestionar,
    validarInstitucion,
    validar,
    Controlador.registrar
);

router.get(
    '/:id',
    consultar,
    validarId,
    validar,
    Controlador.obtenerDetalle
);

router.put(
    '/:id',
    gestionar,
    validarId,
    validarInstitucion,
    validar,
    Controlador.actualizar
);

module.exports = router;
