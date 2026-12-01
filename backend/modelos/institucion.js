
const { conexion } = require('../configuracion/conexion');

async function crear(datos, idUsuario) {
    const [resultado] = await conexion.execute(
        `INSERT INTO instituciones (
            nombre,
            nit,
            tipo,
            departamento,
            municipio,
            direccion,
            telefono,
            correo,
            sitio_web,
            estado,
            registrado_por
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pendiente', ?)`,
        [
            datos.nombre,
            datos.nit || null,
            datos.tipo,
            datos.departamento,
            datos.municipio,
            datos.direccion || null,
            datos.telefono || null,
            datos.correo || null,
            datos.sitio_web || null,
            idUsuario
        ]
    );

    return buscarPorId(resultado.insertId);
}

async function buscarPorId(id) {
    const [filas] = await conexion.execute(
        `SELECT
            i.*,
            u.nombre AS nombre_registrador
         FROM instituciones i
         INNER JOIN usuarios u
            ON i.registrado_por = u.id_usuario
         WHERE i.id_institucion = ?`,
        [id]
    );

    return filas[0] || null;
}

async function buscarDuplicado(datos, excluirId = null) {
    let consulta = `
        SELECT id_institucion, nombre, nit
        FROM instituciones
        WHERE (
            (
                nombre = ?
                AND departamento = ?
                AND municipio = ?
            )
            OR (nit = ? AND nit IS NOT NULL)
        )
    `;

    const parametros = [
        datos.nombre,
        datos.departamento,
        datos.municipio,
        datos.nit || null
    ];

    if (excluirId !== null) {
        consulta += ' AND id_institucion <> ?';
        parametros.push(excluirId);
    }

    consulta += ' LIMIT 1';

    const [filas] = await conexion.execute(
        consulta,
        parametros
    );

    return filas[0] || null;
}

async function listar(filtros = {}) {
    const condiciones = [];
    const parametros = [];

    if (filtros.buscar) {
        const termino = `%${filtros.buscar}%`;

        condiciones.push(`
            (
                i.nombre LIKE ?
                OR i.nit LIKE ?
                OR i.tipo LIKE ?
                OR i.municipio LIKE ?
                OR i.departamento LIKE ?
            )
        `);

        parametros.push(
            termino,
            termino,
            termino,
            termino,
            termino
        );
    }

    if (filtros.tipo) {
        condiciones.push('i.tipo = ?');
        parametros.push(filtros.tipo);
    }

    if (filtros.departamento) {
        condiciones.push('i.departamento = ?');
        parametros.push(filtros.departamento);
    }

    if (filtros.municipio) {
        condiciones.push('i.municipio = ?');
        parametros.push(filtros.municipio);
    }

    if (filtros.estado) {
        condiciones.push('i.estado = ?');
        parametros.push(filtros.estado);
    }

    const donde = condiciones.length
        ? `WHERE ${condiciones.join(' AND ')}`
        : '';

    const pagina = Math.min(
        100000,
        Math.max(1, parseInt(filtros.pagina, 10) || 1)
    );

    const limite = Math.min(
        100,
        Math.max(1, parseInt(filtros.limite, 10) || 10)
    );

    const desplazamiento = (pagina - 1) * limite;

    const columnasPermitidas = {
        nombre: 'i.nombre',
        tipo: 'i.tipo',
        departamento: 'i.departamento',
        municipio: 'i.municipio',
        estado: 'i.estado',
        fecha_registro: 'i.fecha_registro'
    };

    const columna = Object.hasOwn(
        columnasPermitidas,
        filtros.ordenar
    )
        ? columnasPermitidas[filtros.ordenar]
        : 'i.nombre';

    const direccion =
        String(filtros.direccion).toUpperCase() === 'DESC'
            ? 'DESC'
            : 'ASC';

    const [conteo] = await conexion.execute(
        `SELECT COUNT(*) AS total
         FROM instituciones i
         ${donde}`,
        parametros
    );

    const [filas] = await conexion.execute(
        `SELECT
            i.id_institucion,
            i.nombre,
            i.nit,
            i.tipo,
            i.departamento,
            i.municipio,
            i.estado,
            i.fecha_registro
         FROM instituciones i
         ${donde}
         ORDER BY ${columna} ${direccion},
                  i.id_institucion ASC
         LIMIT ? OFFSET ?`,
        [...parametros, limite, desplazamiento]
    );

    const total = Number(conteo[0].total);

    return {
        instituciones: filas,
        paginacion: {
            pagina,
            limite,
            total,
            total_paginas: Math.ceil(total / limite)
        }
    };
}

async function actualizar(id, datos) {
    const [resultado] = await conexion.execute(
        `UPDATE instituciones
         SET nombre = ?,
             nit = ?,
             tipo = ?,
             departamento = ?,
             municipio = ?,
             direccion = ?,
             telefono = ?,
             correo = ?,
             sitio_web = ?
         WHERE id_institucion = ?`,
        [
            datos.nombre,
            datos.nit || null,
            datos.tipo,
            datos.departamento,
            datos.municipio,
            datos.direccion || null,
            datos.telefono || null,
            datos.correo || null,
            datos.sitio_web || null,
            id
        ]
    );

    if (resultado.affectedRows === 0) {
        return null;
    }

    return buscarPorId(id);
}

async function obtenerEstadisticas() {
    const [filas] = await conexion.execute(
        `SELECT
            COUNT(*) AS total,
            COUNT(
                CASE WHEN estado = 'Activa' THEN 1 END
            ) AS activas,
            COUNT(
                CASE WHEN estado = 'Pendiente' THEN 1 END
            ) AS pendientes,
            COUNT(
                CASE WHEN estado = 'Inactiva' THEN 1 END
            ) AS inactivas
         FROM instituciones`
    );

    return filas[0];
}

async function obtenerFiltros() {
    const [tipos] = await conexion.execute(
        `SELECT DISTINCT tipo
         FROM instituciones
         ORDER BY tipo`
    );

    const [departamentos] = await conexion.execute(
        `SELECT DISTINCT departamento
         FROM instituciones
         ORDER BY departamento`
    );

    const [municipios] = await conexion.execute(
        `SELECT DISTINCT departamento, municipio
         FROM instituciones
         ORDER BY departamento, municipio`
    );

    return {
        tipos: tipos.map(fila => fila.tipo),
        departamentos: departamentos.map(
            fila => fila.departamento
        ),
        municipios
    };
}

module.exports = {
    crear,
    buscarPorId,
    buscarDuplicado,
    listar,
    actualizar,
    obtenerEstadisticas,
    obtenerFiltros
};
