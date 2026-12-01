
const Institucion = require('../modelos/institucion');
const Funcionario = require('../modelos/funcionario');

async function registrar(req, res, next) {
    try {
        const datos = req.body;

        const duplicado = await Institucion.buscarDuplicado(
            datos
        );

        if (duplicado) {
            return res.status(409).json({
                mensaje: 'La institucion ya se encuentra registrada'
            });
        }

        const institucion = await Institucion.crear(
            datos,
            req.usuario.id_usuario
        );

        return res.status(201).json({
            mensaje: 'Institucion registrada correctamente',
            institucion
        });

    } catch (error) {
        next(error);
    }
}

async function listar(req, res, next) {
    try {
        const resultado = await Institucion.listar(
            req.query
        );

        return res.json({
            mensaje: resultado.instituciones.length
                ? 'Instituciones consultadas correctamente'
                : 'No se encontraron instituciones con esos criterios',
            ...resultado
        });

    } catch (error) {
        next(error);
    }
}

async function obtenerDetalle(req, res, next) {
    try {
        const id = req.params.id;

        const institucion = await Institucion.buscarPorId(
            id
        );

        if (!institucion) {
            return res.status(404).json({
                mensaje: 'La institucion no existe'
            });
        }

        const contacto = await Funcionario.obtenerVigente(
            id
        );

        const accesoHistorial = [
            'Administrador',
            'Ejecutivo'
        ].includes(req.usuario.rol);

        const informacion = {
            id_institucion: institucion.id_institucion,
            nombre: institucion.nombre,
            nit: institucion.nit,
            tipo: institucion.tipo,
            departamento: institucion.departamento,
            municipio: institucion.municipio,
            direccion: institucion.direccion,
            telefono: institucion.telefono,
            correo: institucion.correo,
            sitio_web: institucion.sitio_web,
            estado: institucion.estado,
            fecha_registro: institucion.fecha_registro
        };

        const resultado = {
            institucion: informacion,
            contacto_vigente: contacto
                ? {
                    id_funcionario: contacto.id_funcionario,
                    nombre: contacto.nombre,
                    cargo: contacto.cargo,
                    ...(accesoHistorial ? {
                        correo: contacto.correo,
                        telefono: contacto.telefono,
                        fecha_inicio: contacto.fecha_inicio
                    } : {})
                }
                : null
        };

        if (accesoHistorial) {
            resultado.historial =
                await Funcionario.obtenerHistorial(id);
        }

        return res.json(resultado);

    } catch (error) {
        next(error);
    }
}

async function actualizar(req, res, next) {
    try {
        const id = req.params.id;
        const datos = req.body;

        const existente = await Institucion.buscarPorId(
            id
        );

        if (!existente) {
            return res.status(404).json({
                mensaje: 'La institucion no existe'
            });
        }

        const duplicado = await Institucion.buscarDuplicado(
            datos,
            id
        );

        if (duplicado) {
            return res.status(409).json({
                mensaje: 'Ya existe otra institucion con esos datos'
            });
        }

        const institucion = await Institucion.actualizar(
            id,
            datos
        );

        return res.json({
            mensaje: 'Institucion actualizada correctamente',
            institucion
        });

    } catch (error) {
        next(error);
    }
}

async function obtenerEstadisticas(req, res, next) {
    try {
        const estadisticas =
            await Institucion.obtenerEstadisticas();

        return res.json({
            estadisticas
        });

    } catch (error) {
        next(error);
    }
}

async function obtenerFiltros(req, res, next) {
    try {
        const filtros =
            await Institucion.obtenerFiltros();

        return res.json({
            filtros
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    registrar,
    listar,
    obtenerDetalle,
    actualizar,
    obtenerEstadisticas,
    obtenerFiltros
};
