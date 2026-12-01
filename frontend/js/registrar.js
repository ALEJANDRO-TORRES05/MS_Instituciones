
document.addEventListener('DOMContentLoaded', () => {
    if (!verificarSesion()) return;

    generarMenu();
    generarBarraSuperior();
    configurarMenuMovil();

    const formulario = document.getElementById('form-registro');

    formulario.addEventListener('submit', registrarInstitucion);
});

async function registrarInstitucion(evento) {
    evento.preventDefault();

    const formulario = evento.currentTarget;

    if (!formulario.reportValidity()) return;

    const datos = {
        nombre: document.getElementById('nombre').value.trim(),
        nit: document.getElementById('nit').value.trim(),
        tipo: document.getElementById('tipo').value.trim(),
        departamento: document.getElementById('departamento').value.trim(),
        municipio: document.getElementById('municipio').value.trim(),
        direccion: document.getElementById('direccion').value.trim(),
        telefono: document.getElementById('telefono').value.trim(),
        correo: document.getElementById('correo').value.trim(),
        sitio_web: document.getElementById('sitio_web').value.trim()
    };

    const boton = document.getElementById('btn-registrar');

    boton.disabled = true;
    boton.innerHTML = `
        <span class="spinner-border spinner-border-sm me-2"></span>
        Registrando...
    `;

    try {
        const respuesta = await API.post('/instituciones', datos);

        mostrarMensaje(
            respuesta.mensaje || 'Institución registrada correctamente.',
            'success'
        );

        formulario.reset();

        if (respuesta.institucion?.id_institucion) {
            setTimeout(() => {
                window.location.href =
                    `funcionarios.html?id=${encodeURIComponent(
                        respuesta.institucion.id_institucion
                    )}`;
            }, 1000);
        }

    } catch (error) {
        mostrarMensaje(
            error.message || 'No fue posible registrar la institución.',
            'danger'
        );

        if (error.detalles?.length) {
            const detalle = error.detalles
                .map(item => `${item.campo}: ${item.mensaje}`)
                .join(' | ');

            mostrarMensaje(detalle, 'danger');
        }

    } finally {
        boton.disabled = false;
        boton.innerHTML = `
            <i class="bi bi-check-circle me-1"></i>
            Registrar institución
        `;
    }
}
