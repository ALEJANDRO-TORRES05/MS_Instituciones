
const {
    body,
    param,
    query,
    validationResult
} = require('express-validator');

function validar(req, res, next) {
    const errores = validationResult(req);

    if (!errores.isEmpty()) {
        return res.status(400).json({
            mensaje: 'Los datos ingresados no son validos',
            errores: errores.array().map(error => ({
                campo: error.path,
                mensaje: error.msg
            }))
        });
    }

    next();
}

function normalizarTexto(valor) {
    return valor.trim().replace(/\s+/g, ' ');
}

const validarLogin = [
    body('usuario')
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage('El usuario es obligatorio')
        .isLength({ max: 60 }),

    body('contrasena')
        .isString()
        .bail()
        .isLength({ min: 1, max: 128 })
        .withMessage('Ingrese una contrasena valida'),

    validar
];

const validarId = [
    param('id')
        .isInt({ min: 1, max: 4294967295 })
        .withMessage('Identificador no valido')
        .toInt(),

    validar
];

const validarInstitucion = [
    body('nombre')
        .isString()
        .bail()
        .customSanitizer(normalizarTexto)
        .isLength({ min: 3, max: 200 })
        .withMessage('Ingrese un nombre valido'),

    body('nit')
        .optional({ values: 'falsy' })
        .isString()
        .bail()
        .trim()
        .matches(/^[0-9-]{5,20}$/)
        .withMessage('El NIT no es valido'),

    body('tipo')
        .isString()
        .bail()
        .customSanitizer(normalizarTexto)
        .isLength({ min: 2, max: 100 })
        .withMessage('El tipo es obligatorio'),

    body('departamento')
        .isString()
        .bail()
        .customSanitizer(normalizarTexto)
        .isLength({ min: 2, max: 100 })
        .withMessage('El departamento es obligatorio'),

    body('municipio')
        .isString()
        .bail()
        .customSanitizer(normalizarTexto)
        .isLength({ min: 2, max: 100 })
        .withMessage('El municipio es obligatorio'),

    body('direccion')
        .optional({ values: 'falsy' })
        .isString()
        .bail()
        .trim()
        .isLength({ max: 250 }),

    body('telefono')
        .optional({ values: 'falsy' })
        .isString()
        .bail()
        .trim()
        .matches(/^[0-9+()\s-]{7,30}$/)
        .withMessage('El telefono no es valido'),

    body('correo')
        .optional({ values: 'falsy' })
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage('El correo no es valido')
        .isLength({ max: 150 }),

    body('sitio_web')
        .optional({ values: 'falsy' })
        .isString()
        .bail()
        .trim()
        .isURL({
            protocols: ['http', 'https'],
            require_protocol: true
        })
        .withMessage('El sitio web no es valido')
        .isLength({ max: 250 }),

    validar
];

const validarFuncionario = [
    body('nombre')
        .isString()
        .bail()
        .customSanitizer(normalizarTexto)
        .isLength({ min: 3, max: 150 })
        .withMessage('El nombre es obligatorio'),

    body('cargo')
        .isString()
        .bail()
        .customSanitizer(normalizarTexto)
        .isLength({ min: 2, max: 120 })
        .withMessage('El cargo es obligatorio'),

    body('correo')
        .optional({ values: 'falsy' })
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage('El correo no es valido')
        .isLength({ max: 150 }),

    body('telefono')
        .optional({ values: 'falsy' })
        .isString()
        .bail()
        .trim()
        .matches(/^[0-9+()\s-]{7,30}$/)
        .withMessage('El telefono no es valido'),

    body('motivo')
        .optional({ values: 'falsy' })
        .isString()
        .bail()
        .trim()
        .isLength({ max: 250 }),

    validar
];

const validarFiltros = [
    query('buscar')
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 150 }),

    query('tipo')
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query('departamento')
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query('municipio')
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query('estado')
        .optional()
        .isIn(['Pendiente', 'Activa', 'Inactiva']),

    query('pagina')
        .optional()
        .isInt({ min: 1, max: 100000 })
        .toInt(),

    query('limite')
        .optional()
        .isInt({ min: 1, max: 100 })
        .toInt(),

    query('ordenar')
        .optional()
        .isIn([
            'nombre',
            'tipo',
            'departamento',
            'municipio',
            'estado',
            'fecha_registro'
        ]),

    query('direccion')
        .optional()
        .isIn(['ASC', 'DESC', 'asc', 'desc']),

    validar
];

module.exports = {
    validar,
    validarLogin,
    validarId,
    validarInstitucion,
    validarFuncionario,
    validarFiltros
};
