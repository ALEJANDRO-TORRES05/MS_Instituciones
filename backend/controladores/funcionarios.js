
const Funcionario = require('../modelos/funcionario');
const Institucion = require('../modelos/institucion');

// Registrar primer contacto y activar institución
async function registrarPrimerContacto(req, res, next) {
    try {
        const resultado = await Funcionario.registrarPrimerContacto(
            req.params.id,
            req.body,
            req.usuario.id_usuario
        );

        return res.status(201).json({
            mensaje: 'Funcionario registrado e institución activada correctamente',
            ...resultado
        });
    } catch (error) {
        next(error);
    }
}

// Registrar funcionario adicional
async function registrarFuncionario(req, res, next) {
    try {
        const resultado = await Funcionario.registrarFuncionario(
            req.params.id,
            req.body,
            req.usuario.id_usuario
        );

        return res.status(201).json({
            mensaje: 'Funcionario registrado correctamente',
            ...resultado
        });
    } catch (error) {
        next(error);
    }
}

// Consultar todos los funcionarios
async function listarFuncionarios(req, res, next) {
    try {
        const id = req.params.id;

        const institucion = await Institucion.buscarPorId(id);

        if (!institucion) {
            return res.status(404).json({
                mensaje: 'La institución no existe'
            });
        }

        const funcionarios = await Funcionario.listarPorInstitucion(id);

        return res.json({
            mensaje: 'Funcionarios consultados correctamente',
            total: funcionarios.length,
            funcionarios
        });
    } catch (error) {
        next(error);
    }
}

// Consultar un funcionario
async function obtenerFuncionario(req, res, next) {
    try {
        const funcionario = await Funcionario.obtenerPorId(
            req.params.id,
            req.params.idFuncionario
        );

        if (!funcionario) {
            return res.status(404).json({
                mensaje: 'Funcionario no encontrado'
            });
        }

        return res.json({ funcionario });
    } catch (error) {
        next(error);
    }
}

// Editar funcionario
async function actualizarFuncionario(req, res, next) {
    try {
        const funcionario = await Funcionario.actualizarFuncionario(
            req.params.id,
            req.params.idFuncionario,
            req.body
        );

        return res.json({
            mensaje: 'Información del funcionario actualizada correctamente',
            funcionario
        });
    } catch (error) {
        next(error);
    }
}

// Activar o inactivar funcionario
async function cambiarEstado(req, res, next) {
    try {
        const activar = req.body.vigente === true;

        const resultado = await Funcionario.cambiarEstadoFuncionario(
            req.params.id,
            req.params.idFuncionario,
            activar,
            req.body.motivo,
            req.usuario.id_usuario
        );

        return res.json(resultado);
    } catch (error) {
        next(error);
    }
}

// Rotación del contacto principal
async function cambiarContacto(req, res, next) {
    try {
        const resultado = await Funcionario.cambiarContacto(
            req.params.id,
            req.body,
            req.usuario.id_usuario
        );

        return res.json({
            mensaje: 'Contacto principal cambiado correctamente',
            ...resultado
        });
    } catch (error) {
        next(error);
    }
}

// Consultar contacto vigente
async function obtenerVigente(req, res, next) {
    try {
        const id = req.params.id;

        const institucion = await Institucion.buscarPorId(id);

        if (!institucion) {
            return res.status(404).json({
                mensaje: 'La institución no existe'
            });
        }

        const contacto = await Funcionario.obtenerVigente(id);

        if (!contacto) {
            return res.json({
                mensaje: 'La institución no tiene un contacto vigente',
                contacto: null
            });
        }

        const accesoCompleto = [
            'Administrador',
            'Ejecutivo'
        ].includes(req.usuario.rol);

        return res.json({
            contacto: accesoCompleto
                ? contacto
                : {
                    id_funcionario: contacto.id_funcionario,
                    id_institucion: contacto.id_institucion,
                    nombre: contacto.nombre,
                    cargo: contacto.cargo
                }
        });
    } catch (error) {
        next(error);
    }
}

// Consultar historial
async function obtenerHistorial(req, res, next) {
    try {
        const id = req.params.id;

        const institucion = await Institucion.buscarPorId(id);

        if (!institucion) {
            return res.status(404).json({
                mensaje: 'La institución no existe'
            });
        }

        const historial = await Funcionario.obtenerHistorial(id);

        return res.json({
            mensaje: historial.length
                ? 'Historial consultado correctamente'
                : 'No existen cambios registrados',
            historial
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    registrarPrimerContacto,
    registrarFuncionario,
    listarFuncionarios,
    obtenerFuncionario,
    actualizarFuncionario,
    cambiarEstado,
    cambiarContacto,
    obtenerVigente,
    obtenerHistorial
};
