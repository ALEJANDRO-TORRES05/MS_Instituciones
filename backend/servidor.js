
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

require('dotenv').config({
    path: path.join(__dirname, '.env')
});

const {
    conexion,
    verificarConexion
} = require('./configuracion/conexion');

const rutasAutenticacion = require('./rutas/autenticacion');
const rutasInstituciones = require('./rutas/instituciones');
const rutasFuncionarios = require('./rutas/funcionarios');
const rutasEventos = require('./rutas/eventos');

const publicadorEventos = require('./servicios/eventos');

const {
    rutaNoEncontrada,
    manejarError
} = require('./intermediarios/errores');

const app = express();
const PUERTO = Number(process.env.PUERTO || 3000);

app.disable('x-powered-by');

app.use(helmet());

app.use(cors({
    origin: false
}));

app.use(express.json({
    limit: '1mb'
}));

app.use(express.urlencoded({
    extended: true,
    limit: '1mb'
}));

// Estado del microservicio
app.get('/api', (req, res) => {
    res.json({
        microservicio: 'MS-Instituciones',
        sistema: 'CRM B2G',
        version: '1.0.0',
        estado: 'Operativo'
    });
});

// Verificar estado del servidor y MySQL
app.get('/api/estado', async (req, res) => {
    try {
        await conexion.query('SELECT 1');

        res.json({
            servidor: 'Activo',
            base_datos: 'Conectada',
            microservicio: 'MS-Instituciones'
        });

    } catch (error) {
        res.status(503).json({
            servidor: 'Activo',
            base_datos: 'Desconectada',
            microservicio: 'MS-Instituciones'
        });
    }
});

// Rutas de la API
app.use('/api/autenticacion', rutasAutenticacion);
app.use('/api/instituciones', rutasInstituciones);
app.use('/api/instituciones', rutasFuncionarios);
app.use('/api/eventos', rutasEventos);

// Archivos del frontend
app.use(express.static(
    path.join(__dirname, '../frontend')
));

// Manejo de errores
app.use(rutaNoEncontrada);
app.use(manejarError);

// Servidor HTTP
let servidor = null;

async function iniciarServidor() {
    try {
        // Verificar conexión con MySQL
        await verificarConexion();

        // Iniciar servidor
        servidor = app.listen(PUERTO, () => {
            console.log('====================================');
            console.log('MS-Instituciones - CRM B2G');
            console.log(`Servidor: http://localhost:${PUERTO}`);
            console.log(`API: http://localhost:${PUERTO}/api`);
            console.log('====================================');
        });

        // Iniciar publicación automática de eventos
        publicadorEventos.iniciarPublicador();

        console.log(
            'Servicio de publicación automática iniciado.'
        );

    } catch (error) {
        console.error(
            'Error al iniciar el servidor:',
            error.message
        );

        process.exit(1);
    }
}

// Cierre ordenado del servidor
async function detenerServidor() {
    console.log('\nCerrando MS-Instituciones...');

    try {
        await publicadorEventos.detenerPublicador();

        if (servidor) {
            await new Promise(resolve => {
                servidor.close(resolve);
            });
        }

        console.log('Servidor detenido correctamente.');
        process.exit(0);

    } catch (error) {
        console.error(
            'Error al cerrar el servidor:',
            error.message
        );

        process.exit(1);
    }
}

process.on('SIGINT', detenerServidor);
process.on('SIGTERM', detenerServidor);

// Iniciar aplicación
iniciarServidor();
