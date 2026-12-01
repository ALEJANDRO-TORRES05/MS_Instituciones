
const bcrypt = require('bcryptjs');
const readline = require('readline/promises');
const { stdin, stdout } = require('process');

const Usuario = require('../modelos/usuario');
const { conexion } = require('../configuracion/conexion');

async function crearAdministrador() {
    const terminal = readline.createInterface({
        input: stdin,
        output: stdout
    });

    try {
        const nombre = (
            await terminal.question('Nombre completo: ')
        ).trim();

        const usuario = (
            await terminal.question('Usuario: ')
        ).trim();

        const correo = (
            await terminal.question('Correo: ')
        ).trim();

        console.log(
            'La contrasena sera visible mientras la escribe.'
        );

        const contrasena = await terminal.question(
            'Contrasena: '
        );

        if (
            !nombre ||
            nombre.length > 150 ||
            !usuario ||
            usuario.length > 60 ||
            correo.length > 150 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ||
            contrasena.length < 12 ||
            Buffer.byteLength(contrasena, 'utf8') > 72
        ) {
            throw new Error(
                'Datos invalidos. Use una contrasena de al menos 12 caracteres y maximo 72 bytes.'
            );
        }

        const existente = await Usuario.buscarPorUsuario(
            usuario
        );

        if (existente) {
            throw new Error('El usuario ya existe');
        }

        const correoExistente =
            await Usuario.buscarPorCorreo(correo);

        if (correoExistente) {
            throw new Error('El correo ya esta registrado');
        }

        const contrasenaHash = await bcrypt.hash(
            contrasena,
            12
        );

        const administrador = await Usuario.crear({
            nombre,
            usuario,
            correo,
            contrasena: contrasenaHash,
            rol: 'Administrador'
        });

        console.log('\nAdministrador creado correctamente');
        console.log('ID:', administrador.id_usuario);
        console.log('Usuario:', administrador.usuario);
        console.log('Rol:', administrador.rol);

    } catch (error) {
        console.error('Error:', error.message);
        process.exitCode = 1;

    } finally {
        terminal.close();
        await conexion.end();
    }
}

crearAdministrador();
