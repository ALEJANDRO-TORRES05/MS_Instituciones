
// Escapar contenido para evitar inyección HTML
function escaparHTML(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Generar menú lateral
function generarMenu() {
    const contenedor = document.getElementById(
        'menu-lateral'
    );

    if (!contenedor) return;

    const usuario = obtenerUsuario();

    const paginaActual =
        window.location.pathname.split('/').pop();

    const opciones = [
        {
            archivo: 'inicio.html',
            icono: 'bi-grid',
            texto: 'Inicio'
        },
        {
            archivo: 'instituciones.html',
            icono: 'bi-buildings',
            texto: 'Instituciones'
        },
        {
            archivo: 'registrar.html',
            icono: 'bi-plus-circle',
            texto: 'Registrar institución'
        },
        {
            archivo: 'funcionarios.html',
            icono: 'bi-people',
            texto: 'Funcionarios'
        },
        {
            archivo: 'integraciones.html',
            icono: 'bi-diagram-3',
            texto: 'Integraciones'
        }
    ];

    const enlaces = opciones.map(opcion => {
        const activa =
            paginaActual === opcion.archivo ||
            (
                paginaActual === 'detalle.html' &&
                opcion.archivo === 'instituciones.html'
            );

        return `
            <a href="${opcion.archivo}"
               class="${activa ? 'activo' : ''}"
               ${activa ? 'aria-current="page"' : ''}>
                <i class="bi ${opcion.icono}"
                   aria-hidden="true"></i>
                <span>${opcion.texto}</span>
            </a>
        `;
    }).join('');

    contenedor.innerHTML = `
        <div class="marca">
            <h2>CRM B2G</h2>
            <p>MS-Instituciones</p>
        </div>

        <nav class="navegacion"
             aria-label="Menú principal">
            ${enlaces}
        </nav>

        <div class="usuario-menu">
            <strong>
                ${escaparHTML(
                    usuario?.nombre || 'Usuario'
                )}
            </strong>

            <small>
                ${escaparHTML(usuario?.rol || '')}
            </small>

            <button
                type="button"
                class="btn-cerrar-sesion"
                id="btn-cerrar-sesion">
                <i class="bi bi-box-arrow-right"
                   aria-hidden="true"></i>
                Cerrar sesión
            </button>
        </div>
    `;

    document
        .getElementById('btn-cerrar-sesion')
        .addEventListener('click', cerrarSesion);
}

// Generar barra superior
function generarBarraSuperior() {
    const contenedor = document.getElementById(
        'barra-superior'
    );

    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="d-flex align-items-center gap-3">
            <button
                type="button"
                class="btn-menu"
                id="btn-menu"
                aria-label="Abrir menú"
                aria-controls="menu-lateral"
                aria-expanded="false">
                <i class="bi bi-list"></i>
            </button>

            <h2>Sistema de gestión institucional</h2>
        </div>

        <span class="text-secondary d-none d-md-block">
            CRM B2G
        </span>
    `;
}

// Menú para celulares
function configurarMenuMovil() {
    const boton = document.getElementById('btn-menu');

    const menu = document.getElementById(
        'menu-lateral'
    );

    const fondo = document.getElementById(
        'fondo-menu'
    );

    if (!boton || !menu || !fondo) return;

    function cerrarMenu() {
        menu.classList.remove('abierto');
        fondo.classList.remove('visible');
        boton.setAttribute('aria-expanded', 'false');
    }

    boton.addEventListener('click', () => {
        const abierto = menu.classList.toggle(
            'abierto'
        );

        fondo.classList.toggle('visible', abierto);

        boton.setAttribute(
            'aria-expanded',
            String(abierto)
        );
    });

    fondo.addEventListener('click', cerrarMenu);

    document.addEventListener('keydown', evento => {
        if (evento.key === 'Escape') {
            cerrarMenu();
        }
    });
}

// Mostrar mensajes
function mostrarMensaje(
    mensaje,
    tipo = 'success',
    id = 'mensaje'
) {
    const contenedor = document.getElementById(id);

    if (!contenedor) return;

    const tiposPermitidos = [
        'success',
        'danger',
        'warning',
        'info'
    ];

    const clase = tiposPermitidos.includes(tipo)
        ? tipo
        : 'info';

    contenedor.innerHTML = '';

    const alerta = document.createElement('div');

    alerta.className = `alert alert-${clase}`;
    alerta.setAttribute('role', 'alert');
    alerta.textContent = mensaje;

    contenedor.appendChild(alerta);
}

// Formatear fechas
function formatearFecha(fecha) {
    if (!fecha) return 'No registrada';

    const valor = new Date(fecha);

    if (Number.isNaN(valor.getTime())) {
        return 'No registrada';
    }

    return valor.toLocaleDateString('es-CO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// Generar indicador de estado
function mostrarEstado(estado) {
    const texto = String(
        estado || 'Sin estado'
    );

    const estados = {
        activa: 'estado-activa',
        activo: 'estado-activo',
        pendiente: 'estado-pendiente',
        inactiva: 'estado-inactiva',
        inactivo: 'estado-inactivo'
    };

    const clase =
        estados[texto.toLowerCase()] || '';

    return `
        <span class="estado ${clase}">
            ${escaparHTML(texto)}
        </span>
    `;
}

// Obtener parámetros de la URL
function obtenerParametro(nombre) {
    return new URLSearchParams(
        window.location.search
    ).get(nombre);
}

// Inicializar interfaz privada
document.addEventListener('DOMContentLoaded', () => {
    const menu = document.getElementById(
        'menu-lateral'
    );

    if (!menu) return;

    if (!verificarSesion()) return;

    generarMenu();
    generarBarraSuperior();
    configurarMenuMovil();
});
