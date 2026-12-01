
const mysql = require('mysql2/promise');
const path = require('path');

require('dotenv').config({
    path: path.join(__dirname, '../.env')
});

const conexion = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'ms_instituciones',

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000,

    charset: 'utf8mb4',
    timezone: 'Z',

    // Permite recuperar la clave pública RSA
    // para la autenticación MySQL en desarrollo.
    allowPublicKeyRetrieval: true
});

async function verificarConexion() {
    let cliente;

    try {
        cliente = await conexion.getConnection();

        await cliente.query('SELECT 1');

        console.log(
            'Conexion con MySQL establecida correctamente'
        );

        return true;

    } catch (error) {
        console.error(
            'Error al conectar con MySQL:',
            error.message
        );

        throw error;

    } finally {
        if (cliente) {
            cliente.release();
        }
    }
}

module.exports = {
    conexion,
    verificarConexion
};
