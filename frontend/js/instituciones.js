
// ======================================================
// MS-INSTITUCIONES - MÓDULO DE INSTITUCIONES
// CRM B2G
// ======================================================

document.addEventListener('DOMContentLoaded', () => {

    // --------------------------------------------------
    // ELEMENTOS DEL DOM
    // --------------------------------------------------

    const formulario = document.getElementById('form-filtros');
    const campoBuscar = document.getElementById('buscar');

    const filtroTipo = document.getElementById('filtro-tipo');
    const filtroDepartamento = document.getElementById('filtro-departamento');
    const filtroMunicipio = document.getElementById('filtro-municipio');
    const filtroEstado = document.getElementById('filtro-estado');

    const selectorLimite = document.getElementById('limite');

    const tabla = document.getElementById('tabla-instituciones');
    const textoResultados = document.getElementById('texto-resultados');
    const informacionPaginacion = document.getElementById('informacion-paginacion');
    const controlesPaginacion = document.getElementById('controles-paginacion');

    const botonBuscar = document.getElementById('btn-buscar');
    const botonLimpiar = document.getElementById('btn-limpiar');

    // --------------------------------------------------
    // VARIABLES
    // --------------------------------------------------

    let paginaActual = 1;
    let totalPaginas = 0;
    let totalRegistros = 0;
    let municipiosDisponibles = [];

    const usuario = obtenerUsuario();

    // --------------------------------------------------
    // PROTECCIÓN DE LA PÁGINA
    // --------------------------------------------------

    if (!verificarSesion()) {
        return;
    }

    // Los usuarios de consulta no pueden registrar.
    if (
        usuario &&
        !['Administrador', 'Ejecutivo'].includes(usuario.rol)
    ) {
        const botonRegistrar = document.getElementById('btn-registrar');

        if (botonRegistrar) {
            botonRegistrar.classList.add('d-none');
        }
    }

    // --------------------------------------------------
    // UTILIDADES
    // --------------------------------------------------

    function escapar(valor) {
        if (typeof escaparHTML === 'function') {
            return escaparHTML(valor);
        }

        return String(valor ?? '').replace(/[&<>"']/g, caracter => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[caracter]);
    }

    function fecha(valor) {
        if (typeof formatearFecha === 'function') {
            return formatearFecha(valor);
        }

        if (!valor) return 'No registrada';

        const fecha = new Date(valor);

        return Number.isNaN(fecha.getTime())
            ? 'No registrada'
            : fecha.toLocaleDateString('es-CO');
    }

    function mostrarAviso(mensaje, tipo = 'danger') {
        if (typeof mostrarMensaje === 'function') {
            mostrarMensaje(mensaje, tipo);
            return;
        }

        const contenedor = document.getElementById('mensaje');

        if (contenedor) {
            contenedor.textContent = mensaje;
            contenedor.className = `alert alert-${tipo}`;
        }
    }

    function limpiarAviso() {
        const contenedor = document.getElementById('mensaje');

        if (contenedor) {
            contenedor.innerHTML = '';
        }
    }

    // --------------------------------------------------
    // CARGAR ESTADÍSTICAS
    // --------------------------------------------------

    async function cargarEstadisticas() {

        try {

            const respuesta = await API.get(
                '/instituciones/estadisticas'
            );

            const datos = respuesta.estadisticas || {};

            document.getElementById('total-instituciones').textContent =
                Number(datos.total || 0).toLocaleString('es-CO');

            document.getElementById('total-activas').textContent =
                Number(datos.activas || 0).toLocaleString('es-CO');

            document.getElementById('total-pendientes').textContent =
                Number(datos.pendientes || 0).toLocaleString('es-CO');

            document.getElementById('total-inactivas').textContent =
                Number(datos.inactivas || 0).toLocaleString('es-CO');

        } catch (error) {

            console.error('Error al cargar estadísticas:', error);

        }

    }

    // --------------------------------------------------
    // CARGAR OPCIONES DE FILTROS
    // --------------------------------------------------

    async function cargarFiltros() {

        try {

            const respuesta = await API.get(
                '/instituciones/filtros'
            );

            const filtros = respuesta.filtros || {};

            // Tipos
            (filtros.tipos || []).forEach(tipo => {

                if (!tipo) return;

                const opcion = document.createElement('option');

                opcion.value = tipo;
                opcion.textContent = tipo;

                filtroTipo.appendChild(opcion);

            });

            // Departamentos
            (filtros.departamentos || []).forEach(departamento => {

                if (!departamento) return;

                const opcion = document.createElement('option');

                opcion.value = departamento;
                opcion.textContent = departamento;

                filtroDepartamento.appendChild(opcion);

            });

            municipiosDisponibles = filtros.municipios || [];

            actualizarMunicipios();

        } catch (error) {

            console.error('Error al cargar filtros:', error);

            mostrarAviso(
                'No fue posible cargar las opciones de los filtros.',
                'warning'
            );

        }

    }

    // --------------------------------------------------
    // ACTUALIZAR MUNICIPIOS SEGÚN DEPARTAMENTO
    // --------------------------------------------------

    function actualizarMunicipios() {

        const departamentoSeleccionado =
            filtroDepartamento.value;

        const municipioAnterior = filtroMunicipio.value;

        filtroMunicipio.innerHTML =
            '<option value="">Todos</option>';

        const municipiosFiltrados = municipiosDisponibles.filter(
            elemento => {

                if (!departamentoSeleccionado) {
                    return true;
                }

                return elemento.departamento === departamentoSeleccionado;

            }
        );

        municipiosFiltrados.forEach(elemento => {

            const opcion = document.createElement('option');

            opcion.value = elemento.municipio;
            opcion.textContent = elemento.municipio;

            filtroMunicipio.appendChild(opcion);

        });

        const existe = Array.from(filtroMunicipio.options).some(
            opcion => opcion.value === municipioAnterior
        );

        if (existe) {
            filtroMunicipio.value = municipioAnterior;
        }

    }

    // --------------------------------------------------
    // OBTENER FILTROS ACTUALES
    // --------------------------------------------------

    function obtenerFiltrosActuales() {

        const parametros = new URLSearchParams();

        const buscar = campoBuscar.value.trim();

        if (buscar) {
            parametros.set('buscar', buscar);
        }

        if (filtroTipo.value) {
            parametros.set('tipo', filtroTipo.value);
        }

        if (filtroDepartamento.value) {
            parametros.set('departamento', filtroDepartamento.value);
        }

        if (filtroMunicipio.value) {
            parametros.set('municipio', filtroMunicipio.value);
        }

        if (filtroEstado.value) {
            parametros.set('estado', filtroEstado.value);
        }

        parametros.set('pagina', paginaActual);

        parametros.set('limite', selectorLimite.value);

        parametros.set('ordenar', 'nombre');

        parametros.set('direccion', 'ASC');

        return parametros.toString();

    }

    // --------------------------------------------------
    // MOSTRAR CARGANDO
    // --------------------------------------------------

    function mostrarCargando() {

        tabla.innerHTML = `
            <tr>
                <td colspan="9">
                    <div class="cargando">
                        <div class="spinner-border text-primary" role="status">
                            <span class="visually-hidden">Cargando...</span>
                        </div>
                        <p class="mt-2 mb-0">
                            Consultando instituciones...
                        </p>
                    </div>
                </td>
            </tr>
        `;

        botonBuscar.disabled = true;

    }

    // --------------------------------------------------
    // MOSTRAR RESULTADOS VACÍOS
    // --------------------------------------------------

    function mostrarSinResultados() {

        tabla.innerHTML = `
            <tr>
                <td colspan="9">
                    <div class="mensaje-vacio">
                        <i class="bi bi-building-x"></i>
                        <strong>No se encontraron instituciones</strong>
                        <p class="mb-0 mt-2">
                            Intenta cambiar los criterios de búsqueda.
                        </p>
                    </div>
                </td>
            </tr>
        `;

    }

    // --------------------------------------------------
    // CONSTRUIR TABLA
    // --------------------------------------------------

    function mostrarInstituciones(instituciones) {

        if (!Array.isArray(instituciones) || instituciones.length === 0) {

            mostrarSinResultados();

            return;

        }

        tabla.innerHTML = instituciones.map(institucion => {

            const id = Number(institucion.id_institucion);

            const estado = typeof mostrarEstado === 'function'
                ? mostrarEstado(institucion.estado)
                : escapar(institucion.estado);

            return `
                <tr>

                    <td>
                        <strong>#${id}</strong>
                    </td>

                    <td>
                        <strong>${escapar(institucion.nombre)}</strong>
                    </td>

                    <td>
                        ${escapar(institucion.nit || 'No registrado')}
                    </td>

                    <td>
                        ${escapar(institucion.tipo)}
                    </td>

                    <td>
                        ${escapar(institucion.departamento)}
                    </td>

                    <td>
                        ${escapar(institucion.municipio)}
                    </td>

                    <td>
                        ${estado}
                    </td>

                    <td>
                        ${fecha(institucion.fecha_registro)}
                    </td>

                    <td>
                        <div class="acciones-tabla">

                            <a
                                href="detalle.html?id=${encodeURIComponent(id)}"
                                class="btn btn-outline-primary btn-sm"
                                title="Consultar institución"
                                aria-label="Consultar ${escapar(institucion.nombre)}">

                                <i class="bi bi-eye"></i>

                            </a>

                        </div>
                    </td>

                </tr>
            `;

        }).join('');

    }

    // --------------------------------------------------
    // CONSTRUIR PAGINACIÓN
    // --------------------------------------------------

    function construirPaginacion() {

        controlesPaginacion.innerHTML = '';

        if (totalPaginas <= 1) {

            informacionPaginacion.textContent =
                `Mostrando ${totalRegistros} registro(s)`;

            return;

        }

        informacionPaginacion.textContent =
            `Página ${paginaActual} de ${totalPaginas} | ${totalRegistros} registro(s)`;

        // Botón anterior
        agregarBotonPagina(
            'Anterior',
            paginaActual - 1,
            paginaActual === 1,
            false
        );

        // Números de página
        let inicio = Math.max(1, paginaActual - 2);

        let fin = Math.min(
            totalPaginas,
            paginaActual + 2
        );

        if (inicio > 1) {
            agregarBotonPagina('1', 1, false, false);
        }

        if (inicio > 2) {
            agregarSeparador();
        }

        for (let pagina = inicio; pagina <= fin; pagina++) {

            agregarBotonPagina(
                String(pagina),
                pagina,
                false,
                pagina === paginaActual
            );

        }

        if (fin < totalPaginas - 1) {
            agregarSeparador();
        }

        if (fin < totalPaginas) {
            agregarBotonPagina(
                String(totalPaginas),
                totalPaginas,
                false,
                false
            );
        }

        // Botón siguiente
        agregarBotonPagina(
            'Siguiente',
            paginaActual + 1,
            paginaActual === totalPaginas,
            false
        );

    }

    function agregarBotonPagina(
        texto,
        pagina,
        deshabilitado,
        activo
    ) {

        const elemento = document.createElement('li');

        elemento.className =
            `page-item${deshabilitado ? ' disabled' : ''}${activo ? ' active' : ''}`;

        const boton = document.createElement('button');

        boton.type = 'button';
        boton.className = 'page-link';
        boton.textContent = texto;
        boton.disabled = deshabilitado;

        if (activo) {
            boton.setAttribute('aria-current', 'page');
        }

        boton.addEventListener('click', () => {

            if (pagina < 1 || pagina > totalPaginas) {
                return;
            }

            paginaActual = pagina;

            cargarInstituciones();

            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });

        });

        elemento.appendChild(boton);

        controlesPaginacion.appendChild(elemento);

    }

    function agregarSeparador() {

        const elemento = document.createElement('li');

        elemento.className = 'page-item disabled';

        elemento.innerHTML = `
            <span class="page-link">...</span>
        `;

        controlesPaginacion.appendChild(elemento);

    }

    // --------------------------------------------------
    // CONSULTAR INSTITUCIONES
    // --------------------------------------------------

    async function cargarInstituciones() {

        limpiarAviso();

        mostrarCargando();

        try {

            const parametros = obtenerFiltrosActuales();

            const respuesta = await API.get(
                `/instituciones?${parametros}`
            );

            const instituciones = respuesta.instituciones || [];

            const paginacion = respuesta.paginacion || {};

            totalRegistros = Number(paginacion.total || 0);

            totalPaginas = Number(
                paginacion.total_paginas || 0
            );

            paginaActual = Number(
                paginacion.pagina || 1
            );

            textoResultados.textContent =
                `${totalRegistros} institución(es) encontrada(s)`;

            mostrarInstituciones(instituciones);

            construirPaginacion();

        } catch (error) {

            console.error(
                'Error al consultar instituciones:',
                error
            );

            tabla.innerHTML = `
                <tr>
                    <td colspan="9">
                        <div class="mensaje-vacio">
                            <i class="bi bi-exclamation-triangle"></i>
                            <strong>No fue posible consultar las instituciones</strong>
                            <p class="mt-2 mb-0">
                                ${escapar(error.message)}
                            </p>
                        </div>
                    </td>
                </tr>
            `;

            textoResultados.textContent =
                'Error al consultar los registros';

            controlesPaginacion.innerHTML = '';

            mostrarAviso(
                error.message || 'Error al consultar instituciones.',
                'danger'
            );

        } finally {

            botonBuscar.disabled = false;

        }

    }

    // --------------------------------------------------
    // APLICAR BÚSQUEDA Y FILTROS
    // --------------------------------------------------

    formulario.addEventListener('submit', evento => {

        evento.preventDefault();

        paginaActual = 1;

        cargarInstituciones();

    });

    // --------------------------------------------------
    // CAMBIO DE DEPARTAMENTO
    // --------------------------------------------------

    filtroDepartamento.addEventListener('change', () => {

        actualizarMunicipios();

        paginaActual = 1;

        cargarInstituciones();

    });

    // --------------------------------------------------
    // CAMBIO DE OTROS FILTROS
    // --------------------------------------------------

    [
        filtroTipo,
        filtroMunicipio,
        filtroEstado
    ].forEach(filtro => {

        filtro.addEventListener('change', () => {

            paginaActual = 1;

            cargarInstituciones();

        });

    });

    // --------------------------------------------------
    // CAMBIAR CANTIDAD DE REGISTROS
    // --------------------------------------------------

    selectorLimite.addEventListener('change', () => {

        paginaActual = 1;

        cargarInstituciones();

    });

    // --------------------------------------------------
    // LIMPIAR FILTROS
    // --------------------------------------------------

    botonLimpiar.addEventListener('click', () => {

        formulario.reset();

        filtroTipo.value = '';
        filtroDepartamento.value = '';
        filtroEstado.value = '';

        actualizarMunicipios();

        filtroMunicipio.value = '';

        paginaActual = 1;

        cargarInstituciones();

    });

    // --------------------------------------------------
    // INICIALIZAR MÓDULO
    // --------------------------------------------------

    async function iniciarModulo() {

        try {

            await Promise.all([
                cargarEstadisticas(),
                cargarFiltros()
            ]);

            await cargarInstituciones();

        } catch (error) {

            console.error(
                'Error al iniciar el módulo:',
                error
            );

            mostrarAviso(
                'No fue posible iniciar el módulo de instituciones.',
                'danger'
            );

        }

    }

    iniciarModulo();

});
