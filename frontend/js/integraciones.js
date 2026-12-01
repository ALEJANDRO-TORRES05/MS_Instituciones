
document.addEventListener('DOMContentLoaded', async () => {
    if (!verificarSesion()) return;

    generarMenu();
    generarBarraSuperior();
    configurarMenuMovil();

    const usuario = obtenerUsuario();

    if (!['Administrador', 'Servicio'].includes(usuario?.rol)) {
        mostrarMensaje(
            'No tienes permisos para consultar las integraciones.',
            'danger'
        );

        document.getElementById('tabla-eventos').innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger py-4">
                    Acceso no autorizado.
                </td>
            </tr>
        `;

        return;
    }

    document.getElementById('form-filtros')
        .addEventListener('submit', evento => {
            evento.preventDefault();
            cargarEventos();
        });

    document.getElementById('btn-actualizar')
        .addEventListener('click', actualizarTodo);

    document.getElementById('btn-limpiar')
        .addEventListener('click', () => {
            document.getElementById('form-filtros').reset();
            cargarEventos();
        });

    await actualizarTodo();
});

async function actualizarTodo() {
    await Promise.all([
        cargarEstadisticas(),
        cargarEventos()
    ]);
}

async function cargarEstadisticas() {
    try {
        const respuesta = await API.get('/eventos/estadisticas');

        const estadisticas = respuesta.estadisticas || {};

        document.getElementById('total-eventos').textContent =
            estadisticas.total ?? 0;

        document.getElementById('eventos-publicados').textContent =
            estadisticas.publicados ?? 0;

        document.getElementById('eventos-pendientes').textContent =
            estadisticas.pendientes ?? 0;

        document.getElementById('eventos-error').textContent =
            estadisticas.errores ?? 0;

    } catch (error) {
        mostrarMensaje(
            `No se pudieron consultar las estadísticas: ${error.message}`,
            'danger'
        );
    }
}

async function cargarEventos() {
    const tabla = document.getElementById('tabla-eventos');

    tabla.innerHTML = `
        <tr>
            <td colspan="7" class="text-center py-4">
                <div class="spinner-border text-primary"></div>
                <p class="mt-2 mb-0">Consultando eventos...</p>
            </td>
        </tr>
    `;

    const tipo = document.getElementById('filtro-tipo').value;
    const estado = document.getElementById('filtro-estado').value;

    const parametros = new URLSearchParams();

    if (tipo) parametros.set('tipo', tipo);
    if (estado) parametros.set('estado', estado);

    try {
        const respuesta = await API.get(
            `/eventos/?${parametros.toString()}`
        );

        const eventos = respuesta.eventos || [];

        document.getElementById('cantidad-eventos').textContent =
            `${eventos.length} evento(s) encontrado(s)`;

        if (!eventos.length) {
            tabla.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-secondary py-4">
                        <i class="bi bi-inbox fs-3 d-block mb-2"></i>
                        No se encontraron eventos con esos criterios.
                    </td>
                </tr>
            `;
            return;
        }

        tabla.innerHTML = eventos.map(evento => `
            <tr>
                <td>
                    <strong>#${escaparHTML(evento.id_evento)}</strong>
                </td>

                <td>
                    ${escaparHTML(evento.institucion || 'No disponible')}
                </td>

                <td>
                    ${formatearTipoEvento(evento.tipo_evento)}
                </td>

                <td>
                    ${formatearEstadoEvento(evento.estado_envio)}
                </td>

                <td>
                    ${escaparHTML(evento.intentos ?? 0)}
                </td>

                <td>
                    ${escaparHTML(formatearFecha(evento.fecha_creacion))}
                </td>

                <td>
                    ${evento.fecha_envio
                        ? escaparHTML(formatearFecha(evento.fecha_envio))
                        : '<span class="text-secondary">Sin enviar</span>'}
                </td>
            </tr>
        `).join('');

    } catch (error) {
        tabla.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger py-4">
                    ${escaparHTML(error.message)}
                </td>
            </tr>
        `;

        document.getElementById('cantidad-eventos').textContent =
            'No fue posible consultar los registros';
    }
}

function formatearTipoEvento(tipo) {
    const tipos = {
        INSTITUCION_ACTIVA: 'Institución activa',
        CONTACTO_CAMBIADO: 'Contacto cambiado'
    };

    return escaparHTML(tipos[tipo] || tipo || 'No identificado');
}

function formatearEstadoEvento(estado) {
    const configuracion = {
        Publicado: {
            clase: 'text-bg-success',
            texto: 'Publicado'
        },
        Pendiente: {
            clase: 'text-bg-warning',
            texto: 'Pendiente'
        },
        Error: {
            clase: 'text-bg-danger',
            texto: 'Error'
        }
    };

    const resultado = configuracion[estado] || {
        clase: 'text-bg-secondary',
        texto: estado || 'Desconocido'
    };

    return `
        <span class="badge ${resultado.clase}">
            ${escaparHTML(resultado.texto)}
        </span>
    `;
}
