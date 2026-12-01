
document.addEventListener('DOMContentLoaded', async () => {

    if (!verificarSesion()) return;

    generarMenu();
    generarBarraSuperior();
    configurarMenuMovil();

    const parametros = new URLSearchParams(
        window.location.search
    );

    const idInstitucion = parametros.get('id');

    if (!idInstitucion || !/^[1-9]\d*$/.test(idInstitucion)) {
        mostrarError('No se ha seleccionado una institución válida.');
        return;
    }

    await cargarDetalle(idInstitucion);

});


// Consultar institución desde el backend

async function cargarDetalle(id) {

    try {

        const respuesta = await API.get(
            `/instituciones/${encodeURIComponent(id)}`
        );

        const institucion = respuesta.institucion;

        if (!institucion) {
            throw new Error(
                'No se encontró la información de la institución.'
            );
        }

        mostrarInstitucion(institucion);

        mostrarContacto(
            respuesta.contacto_vigente,
            institucion
        );

        mostrarHistorial(respuesta.historial);

        document.getElementById('cargando')
            .classList.add('d-none');

        document.getElementById('contenido-detalle')
            .classList.remove('d-none');

    } catch (error) {

        mostrarError(error.message);

    }

}


// Mostrar información general

function mostrarInstitucion(institucion) {

    document.getElementById('nombre-institucion')
        .textContent = institucion.nombre;

    document.getElementById('ubicacion-institucion')
        .textContent = [
            institucion.municipio,
            institucion.departamento
        ].filter(Boolean).join(', ');

    const estado = document.getElementById(
        'estado-institucion'
    );

    estado.textContent = institucion.estado;

    estado.className = 'badge fs-6 ' +
        claseEstado(institucion.estado);

    const datos = [

        ['ID institucional', '#' + institucion.id_institucion],

        ['Nombre de la institución', institucion.nombre],

        ['NIT', institucion.nit],

        ['Tipo de institución', institucion.tipo],

        ['Departamento', institucion.departamento],

        ['Municipio', institucion.municipio],

        ['Dirección', institucion.direccion],

        ['Teléfono institucional', institucion.telefono],

        ['Correo institucional', institucion.correo],

        ['Sitio web', institucion.sitio_web],

        ['Estado', institucion.estado],

        ['Fecha de registro',
            formatearFechaDetalle(institucion.fecha_registro)]

    ];

    document.getElementById('datos-institucion')
        .innerHTML = datos.map(([etiqueta, valor]) =>
            crearDato(etiqueta, valor)
        ).join('');

}


// Mostrar funcionario vigente

function mostrarContacto(contacto, institucion) {

    const contenedor = document.getElementById(
        'datos-contacto'
    );

    const boton = document.getElementById(
        'btn-gestionar-contacto'
    );

    const textoBoton = document.getElementById(
        'texto-boton-contacto'
    );

    const usuario = obtenerUsuario();

    const puedeGestionar = [
        'Administrador',
        'Ejecutivo'
    ].includes(usuario?.rol);

    boton.href = `funcionarios.html?id=${encodeURIComponent(
        institucion.id_institucion
    )}`;

    boton.classList.toggle(
        'd-none',
        !puedeGestionar ||
        institucion.estado === 'Inactiva'
    );

    if (!contacto) {

        contenedor.innerHTML = `
            <div class="alert alert-warning mb-0">
                <i class="bi bi-exclamation-circle me-2"></i>
                Esta institución no tiene un funcionario
                de contacto vigente.
            </div>
        `;

        textoBoton.textContent = 'Registrar contacto';

        return;

    }

    textoBoton.textContent = 'Cambiar contacto';

    const datos = [

        ['Nombre completo', contacto.nombre],

        ['Cargo', contacto.cargo]

    ];

    if ('correo' in contacto) {
        datos.push(['Correo electrónico', contacto.correo]);
    }

    if ('telefono' in contacto) {
        datos.push(['Teléfono', contacto.telefono]);
    }

    if ('fecha_inicio' in contacto) {
        datos.push([
            'Fecha de inicio',
            formatearFechaDetalle(contacto.fecha_inicio)
        ]);
    }

    contenedor.innerHTML = `

        <div class="d-flex align-items-center gap-3 mb-4">

            <div class="bg-success-subtle text-success rounded-circle p-3">
                <i class="bi bi-person-check fs-3"></i>
            </div>

            <div>

                <strong>${escaparHTML(contacto.nombre)}</strong>

                <div class="text-secondary">
                    ${escaparHTML(contacto.cargo)}
                </div>

                <span class="badge text-bg-success mt-1">
                    Contacto vigente
                </span>

            </div>

        </div>

        <div class="row g-4">

            ${datos.map(([etiqueta, valor]) =>
                crearDato(etiqueta, valor)
            ).join('')}

        </div>

    `;

}


// Mostrar historial de funcionarios

function mostrarHistorial(historial) {

    const panel = document.getElementById(
        'panel-historial'
    );

    const vacio = document.getElementById(
        'historial-vacio'
    );

    const tabla = document.getElementById(
        'tabla-historial'
    );

    const cuerpo = document.getElementById(
        'cuerpo-historial'
    );

    // El servidor determina si el usuario
    // tiene permiso para consultar el historial.

    if (!Array.isArray(historial)) {

        panel.classList.add('d-none');

        return;

    }

    panel.classList.remove('d-none');

    vacio.classList.toggle(
        'd-none',
        historial.length > 0
    );

    tabla.classList.toggle(
        'd-none',
        historial.length === 0
    );

    cuerpo.innerHTML = historial.map(registro => `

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
                ${escaparHTML(
                    formatearFechaDetalle(registro.fecha_cambio)
                )}
            </td>

            <td>
                ${escaparHTML(
                    registro.motivo || 'No especificado'
                )}
            </td>

            <td>
                ${escaparHTML(
                    registro.realizado_por || 'No disponible'
                )}
            </td>

        </tr>

    `).join('');

}


// Crear campo informativo

function crearDato(etiqueta, valor) {

    return `

        <div class="col-12 col-sm-6 col-xl-4">

            <div class="dato-etiqueta">
                ${escaparHTML(etiqueta)}
            </div>

            <div class="dato-valor">
                ${escaparHTML(
                    valor === null ||
                    valor === undefined ||
                    valor === ''
                        ? 'No registrado'
                        : valor
                )}
            </div>

        </div>

    `;

}


// Colores de los estados

function claseEstado(estado) {

    switch (estado) {

        case 'Activa':
            return 'bg-success-subtle text-success';

        case 'Pendiente':
            return 'bg-warning-subtle text-warning-emphasis';

        case 'Inactiva':
            return 'bg-secondary-subtle text-secondary';

        default:
            return 'text-bg-secondary';

    }

}


// Formatear fechas

function formatearFechaDetalle(fecha) {

    if (!fecha) return 'No registrada';

    const texto = String(fecha);

    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {

        const [anio, mes, dia] = texto.split('-');

        return `${dia}/${mes}/${anio}`;

    }

    const valor = new Date(fecha);

    if (Number.isNaN(valor.getTime())) {
        return 'Fecha no disponible';
    }

    return valor.toLocaleDateString('es-CO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });

}


// Mostrar errores

function mostrarError(mensaje) {

    document.getElementById('cargando')
        .classList.add('d-none');

    document.getElementById('contenido-detalle')
        .classList.add('d-none');

    const alerta = document.getElementById('mensaje');

    alerta.className = 'alert alert-danger';

    alerta.textContent = mensaje;

}
