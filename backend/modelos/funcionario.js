
const { conexion } = require('../configuracion/conexion');
const Evento = require('./evento');

function errorNegocio(mensaje, status = 400) {
    const error = new Error(mensaje);
    error.status = status;
    return error;
}

// Obtener contacto principal vigente
async function obtenerVigente(idInstitucion) {
    const [filas] = await conexion.execute(
        `SELECT id_funcionario, id_institucion, nombre,
                cargo, correo, telefono, vigente,
                fecha_inicio, fecha_fin
         FROM funcionarios
         WHERE id_institucion = ? AND vigente = 1`,
        [idInstitucion]
    );

    return filas[0] || null;
}

// Consultar todos los funcionarios de una institución
async function listarPorInstitucion(idInstitucion) {
    const [filas] = await conexion.execute(
        `SELECT
            f.id_funcionario,
            f.id_institucion,
            f.nombre,
            f.cargo,
            f.correo,
            f.telefono,
            f.vigente,
            f.fecha_inicio,
            f.fecha_fin,
            u.nombre AS registrado_por
         FROM funcionarios f
         LEFT JOIN usuarios u
            ON f.registrado_por = u.id_usuario
         WHERE f.id_institucion = ?
         ORDER BY f.vigente DESC,
                  f.nombre ASC,
                  f.id_funcionario DESC`,
        [idInstitucion]
    );

    return filas;
}

// Consultar un funcionario específico
async function obtenerPorId(idInstitucion, idFuncionario) {
    const [filas] = await conexion.execute(
        `SELECT
            id_funcionario,
            id_institucion,
            nombre,
            cargo,
            correo,
            telefono,
            vigente,
            fecha_inicio,
            fecha_fin
         FROM funcionarios
         WHERE id_institucion = ?
           AND id_funcionario = ?`,
        [idInstitucion, idFuncionario]
    );

    return filas[0] || null;
}

// Historial de contactos
async function obtenerHistorial(idInstitucion) {
    const [filas] = await conexion.execute(
        `SELECT
            h.id_historial,
            h.fecha_cambio,
            h.motivo,
            anterior.id_funcionario AS id_anterior,
            anterior.nombre AS funcionario_anterior,
            anterior.cargo AS cargo_anterior,
            nuevo.id_funcionario AS id_nuevo,
            nuevo.nombre AS funcionario_nuevo,
            nuevo.cargo AS cargo_nuevo,
            u.nombre AS realizado_por
         FROM historial_contactos h
         INNER JOIN funcionarios anterior
            ON h.id_funcionario_anterior =
               anterior.id_funcionario
         INNER JOIN funcionarios nuevo
            ON h.id_funcionario_nuevo =
               nuevo.id_funcionario
         INNER JOIN usuarios u
            ON h.realizado_por = u.id_usuario
         WHERE h.id_institucion = ?
         ORDER BY h.fecha_cambio DESC,
                  h.id_historial DESC`,
        [idInstitucion]
    );

    return filas;
}

// Insertar un funcionario como contacto vigente
async function insertarContacto(
    cliente,
    idInstitucion,
    datos,
    idUsuario
) {
    const [resultado] = await cliente.execute(
        `INSERT INTO funcionarios (
            id_institucion,
            nombre,
            cargo,
            correo,
            telefono,
            vigente,
            registrado_por
        ) VALUES (?, ?, ?, ?, ?, 1, ?)`,
        [
            idInstitucion,
            datos.nombre,
            datos.cargo,
            datos.correo || null,
            datos.telefono || null,
            idUsuario
        ]
    );

    return resultado.insertId;
}

// Registrar primer funcionario y activar institución
async function registrarPrimerContacto(
    idInstitucion,
    datos,
    idUsuario
) {
    const cliente = await conexion.getConnection();

    try {
        await cliente.beginTransaction();

        const [instituciones] = await cliente.execute(
            `SELECT id_institucion, estado
             FROM instituciones
             WHERE id_institucion = ?
             FOR UPDATE`,
            [idInstitucion]
        );

        const institucion = instituciones[0];

        if (!institucion) {
            throw errorNegocio('La institución no existe', 404);
        }

        if (institucion.estado !== 'Pendiente') {
            throw errorNegocio(
                'La institución no está pendiente de activación',
                409
            );
        }

        const [contactos] = await cliente.execute(
            `SELECT id_funcionario
             FROM funcionarios
             WHERE id_institucion = ?
               AND vigente = 1
             FOR UPDATE`,
            [idInstitucion]
        );

        if (contactos.length) {
            throw errorNegocio(
                'La institución ya tiene un contacto vigente',
                409
            );
        }

        const idFuncionario = await insertarContacto(
            cliente,
            idInstitucion,
            datos,
            idUsuario
        );

        await cliente.execute(
            `UPDATE instituciones
             SET estado = 'Activa'
             WHERE id_institucion = ?`,
            [idInstitucion]
        );

        await Evento.crear(cliente, {
            tipo_evento: 'INSTITUCION_ACTIVA',
            id_institucion: idInstitucion,
            id_funcionario: idFuncionario
        });

        await cliente.commit();

        return {
            id_institucion: idInstitucion,
            id_funcionario: idFuncionario,
            estado: 'Activa'
        };

    } catch (error) {
        await cliente.rollback();
        throw error;
    } finally {
        cliente.release();
    }
}

// Registrar funcionario adicional sin convertirlo en contacto principal
async function registrarFuncionario(
    idInstitucion,
    datos,
    idUsuario
) {
    const cliente = await conexion.getConnection();

    try {
        await cliente.beginTransaction();

        const [instituciones] = await cliente.execute(
            `SELECT id_institucion, estado
             FROM instituciones
             WHERE id_institucion = ?
             FOR UPDATE`,
            [idInstitucion]
        );

        if (!instituciones.length) {
            throw errorNegocio('La institución no existe', 404);
        }

        if (instituciones[0].estado !== 'Activa') {
            throw errorNegocio(
                'La institución debe estar activa',
                409
            );
        }

        // Se registra como no vigente para respetar
        // la restricción de un único contacto principal.
        const [resultado] = await cliente.execute(
            `INSERT INTO funcionarios (
                id_institucion,
                nombre,
                cargo,
                correo,
                telefono,
                vigente,
                fecha_inicio,
                fecha_fin,
                registrado_por
            ) VALUES (?, ?, ?, ?, ?, 0,
                      CURRENT_TIMESTAMP,
                      CURRENT_TIMESTAMP, ?)`,
            [
                idInstitucion,
                datos.nombre,
                datos.cargo,
                datos.correo || null,
                datos.telefono || null,
                idUsuario
            ]
        );

        await cliente.commit();

        return {
            id_funcionario: resultado.insertId,
            id_institucion: idInstitucion,
            vigente: 0
        };

    } catch (error) {
        await cliente.rollback();
        throw error;
    } finally {
        cliente.release();
    }
}

// Editar datos de un funcionario sin alterar su vigencia
async function actualizarFuncionario(
    idInstitucion,
    idFuncionario,
    datos
) {
    const [resultado] = await conexion.execute(
        `UPDATE funcionarios
         SET nombre = ?,
             cargo = ?,
             correo = ?,
             telefono = ?
         WHERE id_institucion = ?
           AND id_funcionario = ?`,
        [
            datos.nombre,
            datos.cargo,
            datos.correo || null,
            datos.telefono || null,
            idInstitucion,
            idFuncionario
        ]
    );

    if (!resultado.affectedRows) {
        const existente = await obtenerPorId(
            idInstitucion,
            idFuncionario
        );

        if (!existente) {
            throw errorNegocio('Funcionario no encontrado', 404);
        }
    }

    return obtenerPorId(idInstitucion, idFuncionario);
}

// Asignar funcionario como contacto principal o inactivarlo
async function cambiarEstadoFuncionario(
    idInstitucion,
    idFuncionario,
    activar,
    motivo,
    idUsuario
) {
    const cliente = await conexion.getConnection();

    try {
        await cliente.beginTransaction();

        const [instituciones] = await cliente.execute(
            `SELECT id_institucion, estado
             FROM instituciones
             WHERE id_institucion = ?
             FOR UPDATE`,
            [idInstitucion]
        );

        if (!instituciones.length) {
            throw errorNegocio('La institución no existe', 404);
        }

        if (instituciones[0].estado !== 'Activa') {
            throw errorNegocio(
                'La institución debe estar activa',
                409
            );
        }

        const [seleccionados] = await cliente.execute(
            `SELECT *
             FROM funcionarios
             WHERE id_institucion = ?
               AND id_funcionario = ?
             FOR UPDATE`,
            [idInstitucion, idFuncionario]
        );

        const seleccionado = seleccionados[0];

        if (!seleccionado) {
            throw errorNegocio('Funcionario no encontrado', 404);
        }

        const [vigentes] = await cliente.execute(
            `SELECT *
             FROM funcionarios
             WHERE id_institucion = ?
               AND vigente = 1
             FOR UPDATE`,
            [idInstitucion]
        );

        const actual = vigentes[0] || null;

        // INACTIVAR
        if (!activar) {
            if (!seleccionado.vigente) {
                throw errorNegocio(
                    'El funcionario ya se encuentra inactivo',
                    409
                );
            }

            await cliente.execute(
                `UPDATE funcionarios
                 SET vigente = 0,
                     fecha_fin = CURRENT_TIMESTAMP
                 WHERE id_funcionario = ?
                   AND id_institucion = ?`,
                [idFuncionario, idInstitucion]
            );

            await cliente.commit();

            return {
                mensaje: 'Funcionario inactivado correctamente',
                id_funcionario: idFuncionario,
                vigente: 0
            };
        }

        // ACTIVAR / ASIGNAR COMO CONTACTO PRINCIPAL
        if (seleccionado.vigente) {
            throw errorNegocio(
                'El funcionario ya es el contacto principal vigente',
                409
            );
        }

        // Primero se libera la restricción UNIQUE.
        if (actual) {
            await cliente.execute(
                `UPDATE funcionarios
                 SET vigente = 0,
                     fecha_fin = CURRENT_TIMESTAMP
                 WHERE id_funcionario = ?
                   AND id_institucion = ?`,
                [actual.id_funcionario, idInstitucion]
            );
        }

        // Después se asigna el nuevo contacto.
        await cliente.execute(
            `UPDATE funcionarios
             SET vigente = 1,
                 fecha_fin = NULL
             WHERE id_funcionario = ?
               AND id_institucion = ?`,
            [idFuncionario, idInstitucion]
        );

        // Registrar historial solo cuando hay reemplazo.
        if (actual) {
            await cliente.execute(
                `INSERT INTO historial_contactos (
                    id_institucion,
                    id_funcionario_anterior,
                    id_funcionario_nuevo,
                    motivo,
                    realizado_por
                ) VALUES (?, ?, ?, ?, ?)`,
                [
                    idInstitucion,
                    actual.id_funcionario,
                    idFuncionario,
                    motivo || 'Cambio de contacto principal',
                    idUsuario
                ]
            );

            await Evento.crear(cliente, {
                tipo_evento: 'CONTACTO_CAMBIADO',
                id_institucion: idInstitucion,
                id_funcionario: idFuncionario,
                id_funcionario_anterior:
                    actual.id_funcionario
            });
        }

        await cliente.commit();

        return {
            mensaje: 'Contacto principal asignado correctamente',
            id_funcionario_anterior:
                actual?.id_funcionario || null,
            id_funcionario_nuevo: idFuncionario,
            vigente: 1
        };

    } catch (error) {
        await cliente.rollback();
        throw error;
    } finally {
        cliente.release();
    }
}

// Compatibilidad con el endpoint anterior de rotación
async function cambiarContacto(
    idInstitucion,
    datos,
    idUsuario
) {
    const cliente = await conexion.getConnection();

    try {
        await cliente.beginTransaction();

        const [instituciones] = await cliente.execute(
            `SELECT id_institucion, estado
             FROM instituciones
             WHERE id_institucion = ?
             FOR UPDATE`,
            [idInstitucion]
        );

        if (!instituciones.length) {
            throw errorNegocio('La institución no existe', 404);
        }

        if (instituciones[0].estado !== 'Activa') {
            throw errorNegocio(
                'La institución debe estar activa',
                409
            );
        }

        const [vigentes] = await cliente.execute(
            `SELECT id_funcionario
             FROM funcionarios
             WHERE id_institucion = ?
               AND vigente = 1
             FOR UPDATE`,
            [idInstitucion]
        );

        const anterior = vigentes[0];

        if (!anterior) {
            throw errorNegocio(
                'No existe un contacto vigente para rotar',
                409
            );
        }

        await cliente.execute(
            `UPDATE funcionarios
             SET vigente = 0,
                 fecha_fin = CURRENT_TIMESTAMP
             WHERE id_funcionario = ?`,
            [anterior.id_funcionario]
        );

        const idNuevo = await insertarContacto(
            cliente,
            idInstitucion,
            datos,
            idUsuario
        );

        await cliente.execute(
            `INSERT INTO historial_contactos (
                id_institucion,
                id_funcionario_anterior,
                id_funcionario_nuevo,
                motivo,
                realizado_por
            ) VALUES (?, ?, ?, ?, ?)`,
            [
                idInstitucion,
                anterior.id_funcionario,
                idNuevo,
                datos.motivo || null,
                idUsuario
            ]
        );

        await Evento.crear(cliente, {
            tipo_evento: 'CONTACTO_CAMBIADO',
            id_institucion: idInstitucion,
            id_funcionario: idNuevo,
            id_funcionario_anterior: anterior.id_funcionario
        });

        await cliente.commit();

        return {
            id_institucion: idInstitucion,
            id_funcionario_anterior: anterior.id_funcionario,
            id_funcionario_nuevo: idNuevo
        };

    } catch (error) {
        await cliente.rollback();
        throw error;
    } finally {
        cliente.release();
    }
}

module.exports = {
    obtenerVigente,
    listarPorInstitucion,
    obtenerPorId,
    obtenerHistorial,
    registrarPrimerContacto,
    registrarFuncionario,
    actualizarFuncionario,
    cambiarEstadoFuncionario,
    cambiarContacto
};
