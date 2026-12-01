
let institucionActual = null;
let contactoActual = null;
let funcionariosActuales = [];
let modoEdicionId = null;

document.addEventListener('DOMContentLoaded', async () => {
    if (!verificarSesion()) return;

    generarMenu();
    generarBarraSuperior();
    configurarMenuMovil();

    const id = obtenerParametro('id');

    if (!id || !/^[1-9]\d*$/.test(id)) {
        mostrarMensaje(
            'No se ha seleccionado una institución válida.',
            'danger'
        );

        document.getElementById('cargando')?.classList.add('d-none');
        return;
    }

    const formulario = document.getElementById('form-funcionario');

    formulario?.addEventListener('submit', guardarFuncionario);

    crearPanelListado();

    await cargarInformacion(id);
});

// Crear panel de gestión de funcionarios
function crearPanelListado() {
    const formulario = document.getElementById('panel-formulario');

    if (!formulario || document.getElementById('panel-listado-funcionarios')) {
        return;
    }

    formulario.insertAdjacentHTML('beforebegin', `
        <section class="panel-funcionario"
                 id="panel-listado-funcionarios">

            <div class="d-flex justify-content-between
                        align-items-center flex-wrap gap-2 mb-3">

                <div>
                    <h3 class="mb-1">
                        <i class="bi bi-people icono-seccion"></i>
                        Funcionarios de la institución
                    </h3>

                    <p class="text-secondary mb-0">
                        Consulta, administra y asigna los funcionarios registrados.
                    </p>
                </div>

                <span class="badge text-bg-primary"
                      id="total-funcionarios">
                    0 funcionarios
                </span>

            </div>

            <div class="table-responsive">
                <table class="table table-hover align-middle">
                    <thead class="table-light">
                        <tr>
                            <th>Funcionario</th>
                            <th>Contacto</th>
                            <th>Estado</th>
                            <th>Registro</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody id="tabla-funcionarios">
                        <tr>
                            <td colspan="5" class="text-center py-4">
                                Consultando funcionarios...
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="small text-secondary">
                El contacto principal vigente se identifica con una etiqueta verde.
            </div>

        </section>
    `);

    document.getElementById('tabla-funcionarios')
        .addEventListener('click', gestionarAccionFuncionario);
}

// Cargar toda la información
async function cargarInformacion(id) {
    try {
        const respuesta = await API.get(
            `/instituciones/${encodeURIComponent(id)}`
        );

        institucionActual = respuesta.institucion;
        contactoActual = respuesta.contacto_vigente;

        if (!institucionActual) {
            throw new Error('No se encontró la institución.');
        }

        mostrarInstitucion();
        mostrarContacto();

        mostrarHistorial(respuesta.historial || []);

        await cargarFuncionarios();

        configurarFormulario();

        document.getElementById('cargando')?.classList.add('d-none');

        document.getElementById('contenido-funcionarios')
            ?.classList.remove('d-none');

    } catch (error) {
        document.getElementById('cargando')?.classList.add('d-none');
        mostrarMensaje(error.message, 'danger');
    }
}

// Mostrar información institucional
function mostrarInstitucion() {
    document.getElementById('nombre-institucion').textContent =
        institucionActual.nombre || 'Sin nombre';

    document.getElementById('nit-institucion').textContent =
        institucionActual.nit || 'No registrado';

    document.getElementById('ubicacion-institucion').textContent = [
        institucionActual.municipio,
        institucionActual.departamento
    ].filter(Boolean).join(', ');

    const estado = document.getElementById('estado-institucion');

    estado.textContent = institucionActual.estado || 'Sin estado';

    estado.className = 'badge ' + claseEstado(
        institucionActual.estado
    );
}

// Mostrar contacto principal
function mostrarContacto() {
    const contenedor = document.getElementById('contacto-actual');

    if (!contactoActual) {
        contenedor.innerHTML = `
            <div class="alert alert-warning mb-0">
                <i class="bi bi-exclamation-circle me-2"></i>
                Esta institución no tiene un funcionario de contacto vigente.
                Puedes asignar uno desde el listado.
            </div>
        `;
        return;
    }

    contenedor.innerHTML = `
        <div class="contacto-actual">

            <div class="d-flex align-items-center gap-3 mb-3">

                <div class="bg-success-subtle text-success rounded-circle p-3">
                    <i class="bi bi-person-check fs-3"></i>
                </div>

                <div>
                    <h5 class="mb-1">
                        ${escaparHTML(contactoActual.nombre)}
                    </h5>

                    <div class="text-secondary">
                        ${escaparHTML(contactoActual.cargo)}
                    </div>

                    <span class="badge text-bg-success mt-2">
                        Contacto principal vigente
                    </span>
                </div>

            </div>

            <div class="row g-3">

                <div class="col-md-6">
                    <small class="text-secondary">Correo electrónico</small>
                    <div>
                        ${escaparHTML(contactoActual.correo || 'No registrado')}
                    </div>
                </div>

                <div class="col-md-6">
                    <small class="text-secondary">Teléfono</small>
                    <div>
                        ${escaparHTML(contactoActual.telefono || 'No registrado')}
                    </div>
                </div>

            </div>

        </div>
    `;
}

// Consultar funcionarios
async function cargarFuncionarios() {
    const respuesta = await API.get(
        `/instituciones/${institucionActual.id_institucion}/funcionarios`
    );

    funcionariosActuales = respuesta.funcionarios || [];

    mostrarListadoFuncionarios();
}

// Construir listado
function mostrarListadoFuncionarios() {
    const tabla = document.getElementById('tabla-funcionarios');

    const total = document.getElementById('total-funcionarios');

    total.textContent =
        `${funcionariosActuales.length} funcionario(s)`;

    if (!funcionariosActuales.length) {
        tabla.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-secondary py-4">
                    No hay funcionarios registrados.
                </td>
            </tr>
        `;
        return;
    }

    const usuario = obtenerUsuario();

    const puedeGestionar = [
        'Administrador',
        'Ejecutivo'
    ].includes(usuario?.rol);

    tabla.innerHTML = funcionariosActuales.map(funcionario => {
        const vigente = Number(funcionario.vigente) === 1;

        let acciones = `
            <span class="text-secondary small">
                Solo consulta
            </span>
        `;

        if (puedeGestionar) {
            acciones = `
                <div class="d-flex gap-1 flex-wrap">

                    <button
                        type="button"
                        class="btn btn-sm btn-outline-primary"
                        data-accion="editar"
                        data-id="${funcionario.id_funcionario}"
                        title="Editar funcionario">
                        <i class="bi bi-pencil"></i>
                    </button>

                    ${
                        vigente
                        ? `
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-danger"
                                data-accion="inactivar"
                                data-id="${funcionario.id_funcionario}">
                                <i class="bi bi-person-dash"></i>
                                Inactivar
                            </button>
                        `
                        : `
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-success"
                                data-accion="activar"
                                data-id="${funcionario.id_funcionario}">
                                <i class="bi bi-person-check"></i>
                                Asignar
                            </button>
                        `
                    }

                </div>
            `;
        }

        return `
            <tr>

                <td>
                    <strong>
                        ${escaparHTML(funcionario.nombre)}
                    </strong>

                    <div class="small text-secondary">
                        ${escaparHTML(funcionario.cargo)}
                    </div>
                </td>

                <td>
                    <div class="small">
                        ${escaparHTML(funcionario.correo || 'Sin correo')}
                    </div>

                    <div class="small text-secondary">
                        ${escaparHTML(funcionario.telefono || 'Sin teléfono')}
                    </div>
                </td>

                <td>
                    ${
                        vigente
                        ? '<span class="badge text-bg-success">Contacto vigente</span>'
                        : '<span class="badge text-bg-secondary">No vigente</span>'
                    }
                </td>

                <td>
                    <div class="small">
                        ${escaparHTML(formatearFecha(funcionario.fecha_inicio))}
                    </div>

                    ${
                        funcionario.fecha_fin
                        ? `
                            <div class="small text-secondary">
                                Fin: ${escaparHTML(formatearFecha(funcionario.fecha_fin))}
                            </div>
                        `
                        : ''
                    }
                </td>

                <td>${acciones}</td>

            </tr>
        `;
    }).join('');
}

// Ejecutar acciones de la tabla
async function gestionarAccionFuncionario(evento) {
    const boton = evento.target.closest('button[data-accion]');

    if (!boton) return;

    const id = Number(boton.dataset.id);
    const accion = boton.dataset.accion;

    const funcionario = funcionariosActuales.find(
        item => Number(item.id_funcionario) === id
    );

    if (!funcionario) return;

    if (accion === 'editar') {
        editarFuncionario(funcionario);
        return;
    }

    if (accion === 'activar') {
        await cambiarEstado(id, true);
        return;
    }

    if (accion === 'inactivar') {
        await cambiarEstado(id, false);
    }
}

// Preparar edición
function editarFuncionario(funcionario) {
    modoEdicionId = Number(funcionario.id_funcionario);

    document.getElementById('nombre').value =
        funcionario.nombre || '';

    document.getElementById('cargo').value =
        funcionario.cargo || '';

    document.getElementById('correo').value =
        funcionario.correo || '';

    document.getElementById('telefono').value =
        funcionario.telefono || '';

    document.getElementById('titulo-formulario').textContent =
        'Editar funcionario';

    document.getElementById('descripcion-formulario').textContent =
        'Actualiza los datos del funcionario seleccionado.';

    document.getElementById('texto-boton').textContent =
        'Guardar cambios';

    document.getElementById('campo-motivo').classList.add('d-none');

    document.getElementById('panel-formulario')
        .scrollIntoView({ behavior: 'smooth' });
}

// Cancelar edición
function cancelarEdicion() {
    modoEdicionId = null;

    document.getElementById('form-funcionario').reset();

    configurarFormulario();
}

// Activar o inactivar
async function cambiarEstado(id, activar) {
    const funcionario = funcionariosActuales.find(
        item => Number(item.id_funcionario) === id
    );

    if (!funcionario) return;

    let motivo = '';

    if (activar) {
        motivo = prompt(
            'Motivo de la asignación del contacto principal:',
            'Cambio de funcionario responsable'
        );

        if (motivo === null) return;
    } else {
        if (!confirm(
            `¿Deseas inactivar a ${funcionario.nombre}?`
        )) {
            return;
        }
    }

    try {
        const respuesta = await API.patch(
            `/instituciones/${institucionActual.id_institucion}/funcionarios/${id}/estado`,
            {
                vigente: activar,
                motivo
            }
        );

        mostrarMensaje(
            respuesta.mensaje || 'Estado actualizado correctamente.',
            'success'
        );

        await cargarInformacion(
            institucionActual.id_institucion
        );

    } catch (error) {
        mostrarMensaje(error.message, 'danger');
    }
}

// Configurar formulario
function configurarFormulario() {
    const usuario = obtenerUsuario();

    const puedeGestionar = [
        'Administrador',
        'Ejecutivo'
    ].includes(usuario?.rol);

    const formulario = document.getElementById('panel-formulario');

    const titulo = document.getElementById('titulo-formulario');

    const descripcion = document.getElementById(
        'descripcion-formulario'
    );

    const textoBoton = document.getElementById('texto-boton');

    const campoMotivo = document.getElementById('campo-motivo');

    const boton = document.getElementById('btn-guardar');

    if (!puedeGestionar || institucionActual.estado === 'Inactiva') {
        formulario?.classList.add('d-none');
        return;
    }

    formulario?.classList.remove('d-none');

    if (modoEdicionId) {
        titulo.textContent = 'Editar funcionario';

        descripcion.textContent =
            'Actualiza la información del funcionario seleccionado.';

        textoBoton.textContent = 'Guardar cambios';

        campoMotivo?.classList.add('d-none');

    } else if (
        institucionActual.estado === 'Pendiente' &&
        !contactoActual
    ) {
        titulo.textContent = 'Registrar primer funcionario de contacto';

        descripcion.textContent =
            'Registra el primer contacto para activar la institución.';

        textoBoton.textContent =
            'Registrar funcionario y activar institución';

        campoMotivo?.classList.add('d-none');

    } else {
        titulo.textContent = 'Registrar nuevo funcionario';

        descripcion.textContent =
            'Registra un funcionario adicional. Quedará disponible para asignarlo como contacto principal.';

        textoBoton.textContent = 'Registrar funcionario';

        campoMotivo?.classList.add('d-none');
    }

    if (boton) boton.disabled = false;
}

// Guardar funcionario
async function guardarFuncionario(evento) {
    evento.preventDefault();

    if (!institucionActual) return;

    const formulario = evento.currentTarget;

    if (!formulario.reportValidity()) return;

    const datos = {
        nombre: document.getElementById('nombre').value.trim(),
        cargo: document.getElementById('cargo').value.trim(),
        correo: document.getElementById('correo').value.trim(),
        telefono: document.getElementById('telefono').value.trim()
    };

    const boton = document.getElementById('btn-guardar');

    const textoBoton = document.getElementById('texto-boton');

    boton.disabled = true;

    textoBoton.textContent = 'Procesando...';

    try {
        let respuesta;

        // Editar funcionario existente
        if (modoEdicionId) {
            respuesta = await API.put(
                `/instituciones/${institucionActual.id_institucion}/funcionarios/${modoEdicionId}`,
                datos
            );

        // Registrar primer contacto
        } else if (
            institucionActual.estado === 'Pendiente' &&
            !contactoActual
        ) {
            respuesta = await API.post(
                `/instituciones/${institucionActual.id_institucion}/contacto`,
                datos
            );

        // Registrar funcionario adicional
        } else {
            respuesta = await API.post(
                `/instituciones/${institucionActual.id_institucion}/funcionarios`,
                datos
            );
        }

        mostrarMensaje(
            respuesta.mensaje || 'Operación realizada correctamente.',
            'success'
        );

        modoEdicionId = null;

        formulario.reset();

        await cargarInformacion(
            institucionActual.id_institucion
        );

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

    } catch (error) {
        mostrarMensaje(error.message, 'danger');

    } finally {
        boton.disabled = false;
        configurarFormulario();
    }
}

// Mostrar historial
function mostrarHistorial(historial) {
    const vacio = document.getElementById('historial-vacio');

    const contenedor = document.getElementById(
        'contenedor-historial'
    );

    const tabla = document.getElementById('tabla-historial');

    if (!Array.isArray(historial) || historial.length === 0) {
        vacio.classList.remove('d-none');
        contenedor.classList.add('d-none');
        return;
    }

    vacio.classList.add('d-none');
    contenedor.classList.remove('d-none');

    tabla.innerHTML = historial.map(registro => `
        <tr>
            <td>
                <strong>
                    ${escaparHTML(registro.funcionario_anterior)}
                </strong>

                <div class="small text-secondary">
                    ${escaparHTML(registro.cargo_anterior)}
                </div>
            </td>

            <td>
                <strong>
                    ${escaparHTML(registro.funcionario_nuevo)}
                </strong>

                <div class="small text-secondary">
                    ${escaparHTML(registro.cargo_nuevo)}
                </div>
            </td>

            <td>
                ${escaparHTML(formatearFecha(registro.fecha_cambio))}
            </td>

            <td>
                ${escaparHTML(registro.motivo || 'No especificado')}
            </td>

            <td>
                ${escaparHTML(registro.realizado_por || 'No disponible')}
            </td>
        </tr>
    `).join('');
}

// Estados de institución
function claseEstado(estado) {
    switch (estado) {
        case 'Activa':
            return 'text-bg-success';

        case 'Pendiente':
            return 'text-bg-warning';

        case 'Inactiva':
            return 'text-bg-secondary';

        default:
            return 'text-bg-secondary';
    }
}
