
document.addEventListener('DOMContentLoaded', () => {

    const formulario = document.getElementById(
        'formulario-login'
    );

    const campoUsuario = document.getElementById(
        'usuario'
    );

    const campoContrasena = document.getElementById(
        'contrasena'
    );

    const botonIngresar = document.getElementById(
        'btn-ingresar'
    );

    const botonMostrar = document.getElementById(
        'mostrar-contrasena'
    );

    const iconoContrasena = document.getElementById(
        'icono-contrasena'
    );

    // Redireccionar si existe una sesión
    if (obtenerToken() && obtenerUsuario()) {
        window.location.replace('inicio.html');
        return;
    }

    // Mostrar u ocultar contraseña
    botonMostrar.addEventListener('click', () => {

        const visible =
            campoContrasena.type === 'password';

        campoContrasena.type = visible
            ? 'text'
            : 'password';

        iconoContrasena.className = visible
            ? 'bi bi-eye-slash'
            : 'bi bi-eye';

        botonMostrar.setAttribute(
            'aria-label',
            visible
                ? 'Ocultar contraseña'
                : 'Mostrar contraseña'
        );

        botonMostrar.setAttribute(
            'aria-pressed',
            String(visible)
        );

    });

    // Procesar inicio de sesión
    formulario.addEventListener('submit', async evento => {

        evento.preventDefault();

        const usuario = campoUsuario.value.trim();

        const contrasena = campoContrasena.value;

        document.getElementById(
            'mensaje'
        ).innerHTML = '';

        if (!usuario || !contrasena) {

            mostrarMensaje(
                'Debes ingresar el usuario y la contraseña.',
                'warning'
            );

            return;
        }

        botonIngresar.disabled = true;

        botonIngresar.innerHTML = `
            <span
                class="spinner-border spinner-border-sm me-2"
                aria-hidden="true">
            </span>
            Iniciando sesión...
        `;

        try {

            const respuesta = await API.post(
                '/autenticacion/login',
                {
                    usuario,
                    contrasena
                },
                false
            );

            if (!respuesta.token || !respuesta.usuario) {

                throw new Error(
                    'La respuesta del servidor no es válida.'
                );

            }

            guardarSesion(
                respuesta.token,
                respuesta.usuario
            );

            window.location.replace('inicio.html');

        } catch (error) {

            mostrarMensaje(
                error.message ||
                'No fue posible iniciar sesión.',
                'danger'
            );

            campoContrasena.value = '';

            campoContrasena.focus();

        } finally {

            botonIngresar.disabled = false;

            botonIngresar.innerHTML = `
                <i class="bi bi-box-arrow-in-right"></i>
                Iniciar sesión
            `;

        }

    });

});
