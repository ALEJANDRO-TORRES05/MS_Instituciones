
const { randomUUID } = require('crypto');
const { conexion } = require('../configuracion/conexion');

const MAXIMO_INTENTOS = 5;

// Crear un nuevo evento
async function crear(cliente, datos) {
    const identificador = randomUUID();

    const contenido = {
        identificador,
        tipo_evento: datos.tipo_evento,
        origen: 'MS-Instituciones',
        version: 1,
        fecha: new Date().toISOString(),
        id_institucion: datos.id_institucion,
        id_funcionario: datos.id_funcionario
    };

    if (datos.id_funcionario_anterior) {
        contenido.id_funcionario_anterior =
            datos.id_funcionario_anterior;
    }

    const [resultado] = await cliente.execute(
        `INSERT INTO eventos (
            identificador,
            id_institucion,
            id_funcionario,
            tipo_evento,
            contenido,
            estado_envio
        ) VALUES (?, ?, ?, ?, ?, 'Pendiente')`,
        [
            identificador,
            datos.id_institucion,
            datos.id_funcionario,
            datos.tipo_evento,
            JSON.stringify(contenido)
        ]
    );

    return {
        id_evento: resultado.insertId,
        identificador,
        contenido
    };
}

// Obtener eventos pendientes y errores que todavía
// tengan intentos disponibles
async function obtenerPendientes(limite = 20) {
    const cantidad = Math.min(
        100,
        Math.max(1, parseInt(limite, 10) || 20)
    );

    const [filas] = await conexion.execute(
        `SELECT *
         FROM eventos
         WHERE estado_envio IN ('Pendiente', 'Error')
           AND intentos < ?
         ORDER BY id_evento ASC
         LIMIT ?`,
        [MAXIMO_INTENTOS, cantidad]
    );

    return filas;
}

// Marcar evento como publicado
async function marcarPublicado(id) {
    await conexion.execute(
        `UPDATE eventos
         SET estado_envio = 'Publicado',
             intentos = intentos + 1,
             fecha_envio = CURRENT_TIMESTAMP,
             ultimo_error = NULL
         WHERE id_evento = ?
           AND estado_envio <> 'Publicado'`,
        [id]
    );
}

// Marcar evento con error
async function marcarError(id, mensaje) {
    await conexion.execute(
        `UPDATE eventos
         SET estado_envio = 'Error',
             intentos = intentos + 1,
             ultimo_error = ?
         WHERE id_evento = ?
           AND estado_envio <> 'Publicado'
           AND intentos < ?`,
        [
            String(mensaje).slice(0, 1000),
            id,
            MAXIMO_INTENTOS
        ]
    );
}

// Listar eventos con filtros
async function listar(filtros = {}) {
    const condiciones = [];
    const parametros = [];

    if (filtros.estado) {
        condiciones.push('e.estado_envio = ?');
        parametros.push(filtros.estado);
    }

    if (filtros.tipo) {
        condiciones.push('e.tipo_evento = ?');
        parametros.push(filtros.tipo);
    }

    const donde = condiciones.length
        ? `WHERE ${condiciones.join(' AND ')}`
        : '';

    const [filas] = await conexion.execute(
        `SELECT
            e.id_evento,
            e.identificador,
            e.tipo_evento,
            e.estado_envio,
            e.intentos,
            e.fecha_creacion,
            e.fecha_envio,
            e.id_institucion,
            i.nombre AS institucion
         FROM eventos e
         INNER JOIN instituciones i
            ON e.id_institucion = i.id_institucion
         ${donde}
         ORDER BY e.id_evento DESC
         LIMIT 100`,
        parametros
    );

    return filas;
}

// Obtener estadísticas de eventos
async function obtenerEstadisticas() {
    const [filas] = await conexion.execute(
        `SELECT
            COUNT(*) AS total,

            COUNT(
                CASE WHEN estado_envio = 'Pendiente'
                THEN 1 END
            ) AS pendientes,

            COUNT(
                CASE WHEN estado_envio = 'Publicado'
                THEN 1 END
            ) AS publicados,

            COUNT(
                CASE WHEN estado_envio = 'Error'
                THEN 1 END
            ) AS errores,

            COUNT(
                CASE WHEN intentos >= ?
                THEN 1 END
            ) AS intentos_agotados

         FROM eventos`,
        [MAXIMO_INTENTOS]
    );

    return filas[0];
}

module.exports = {
    crear,
    obtenerPendientes,
    marcarPublicado,
    marcarError,
    listar,
    obtenerEstadisticas
};
