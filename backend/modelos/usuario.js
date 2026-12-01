
const { conexion } = require('../configuracion/conexion');

async function buscarPorUsuario(usuario) {
    const [filas] = await conexion.execute(
        `SELECT *
         FROM usuarios
         WHERE usuario = ?
         LIMIT 1`,
        [usuario]
    );

    return filas[0] || null;
}

async function buscarPorId(id) {
    const [filas] = await conexion.execute(
        `SELECT id_usuario, nombre, usuario,
                correo, rol, estado, fecha_registro
         FROM usuarios
         WHERE id_usuario = ?
         LIMIT 1`,
        [id]
    );

    return filas[0] || null;
}

async function buscarPorCorreo(correo) {
    const [filas] = await conexion.execute(
        `SELECT id_usuario, nombre, usuario, correo
         FROM usuarios
         WHERE correo = ?
         LIMIT 1`,
        [correo]
    );

    return filas[0] || null;
}

async function crear(datos) {
    const [resultado] = await conexion.execute(
        `INSERT INTO usuarios (
            nombre,
            usuario,
            correo,
            contrasena,
            rol
        ) VALUES (?, ?, ?, ?, ?)`,
        [
            datos.nombre,
            datos.usuario,
            datos.correo,
            datos.contrasena,
            datos.rol
        ]
    );

    return buscarPorId(resultado.insertId);
}

module.exports = {
    buscarPorUsuario,
    buscarPorId,
    buscarPorCorreo,
    crear
};
