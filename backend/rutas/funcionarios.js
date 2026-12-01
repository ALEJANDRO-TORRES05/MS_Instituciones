
const express = require('express');
const { param, body } = require('express-validator');

const Controlador = require('../controladores/funcionarios');

const {
    autenticar,
    autorizar
} = require('../intermediarios/autenticacion');

const {
    validar,
    validarId,
    validarFuncionario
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

const validarIdFuncionario = [
    param('idFuncionario')
        .isInt({ min: 1, max: 4294967295 })
        .withMessage('Identificador de funcionario no válido')
        .toInt(),
    validar
];

const validarEstado = [
    body('vigente')
        .isBoolean()
        .withMessage('El estado debe ser verdadero o falso'),
    body('motivo')
        .optional({ values: 'falsy' })
        .isString()
        .trim()
        .isLength({ max: 250 })
        .withMessage('El motivo no puede superar 250 caracteres'),
    validar
];

// Consultar funcionarios de una institución
router.get(
    '/:id/funcionarios',
    consultar,
    validarId,
    validar,
    Controlador.listarFuncionarios
);

// Consultar un funcionario
router.get(
    '/:id/funcionarios/:idFuncionario',
    consultar,
    validarId,
    validarIdFuncionario,
    Controlador.obtenerFuncionario
);

// Registrar primer contacto
router.post(
    '/:id/contacto',
    gestionar,
    validarId,
    validarFuncionario,
    validar,
    Controlador.registrarPrimerContacto
);

// Registrar funcionario adicional
router.post(
    '/:id/funcionarios',
    gestionar,
    validarId,
    validarFuncionario,
    validar,
    Controlador.registrarFuncionario
);

// Editar funcionario
router.put(
    '/:id/funcionarios/:idFuncionario',
    gestionar,
    validarId,
    validarIdFuncionario,
    validarFuncionario,
    validar,
    Controlador.actualizarFuncionario
);

// Activar, inactivar o asignar contacto principal
router.patch(
    '/:id/funcionarios/:idFuncionario/estado',
    gestionar,
    validarId,
    validarIdFuncionario,
    validarEstado,
    Controlador.cambiarEstado
);

// Compatibilidad con la rotación anterior
router.put(
    '/:id/contacto',
    gestionar,
    validarId,
    validarFuncionario,
    validar,
    Controlador.cambiarContacto
);

// Consultar contacto principal vigente
router.get(
    '/:id/contacto',
    consultar,
    validarId,
    validar,
    Controlador.obtenerVigente
);

// Consultar historial
router.get(
    '/:id/historial',
    consultar,
    validarId,
    validar,
    Controlador.obtenerHistorial
);

module.exports = router;
