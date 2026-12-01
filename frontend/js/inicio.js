
// Mostrar saludo al usuario autenticado
function cargarBienvenida() {

    const usuario = obtenerUsuario();

    const elemento = document.getElementById(
        'mensaje-bienvenida'
    );

    if (usuario && elemento) {

        elemento.textContent =
            `Bienvenido, ${usuario.nombre}. ` +
            'Consulta el resumen de gestión institucional.';

    }

}

// Obtener cantidad de instituciones
async function obtenerCantidad(estado = null) {

    const parametros = new URLSearchParams({
        pagina: '1',
        limite: '1'
    });

    if (estado) {

        parametros.set('estado', estado);

    }

    const respuesta = await API.get(
        `/instituciones?${parametros.toString()}`
    );

    const total = Number(
        respuesta.paginacion?.total
    );

    if (!Number.isFinite(total)) {

        throw new Error(
            'No fue posible obtener el total de instituciones.'
        );

    }

    return total;

}

// Cargar estadísticas del panel
async function cargarEstadisticas() {

    const indicadores = [
        {
            id: 'total-instituciones',
            estado: null
        },
        {
            id: 'total-activas',
            estado: 'Activa'
        },
        {
            id: 'total-pendientes',
            estado: 'Pendiente'
        },
        {
            id: 'total-inactivas',
            estado: 'Inactiva'
        }
    ];

    const resultados = await Promise.allSettled(

        indicadores.map(indicador =>
            obtenerCantidad(indicador.estado)
        )

    );

    let errores = 0;

    resultados.forEach((resultado, indice) => {

        const elemento = document.getElementById(
            indicadores[indice].id
        );

        if (resultado.status === 'fulfilled') {

            elemento.textContent =
                resultado.value.toLocaleString('es-CO');

        } else {

            elemento.textContent = '—';

            errores++;

        }

    });

    if (errores > 0) {

        mostrarMensaje(
            'No fue posible cargar todas las estadísticas.',
            'warning'
        );

    }

}

// Cargar instituciones registradas
async function cargarInstituciones() {

    const tabla = document.getElementById(
        'tabla-instituciones'
    );

    try {

        const respuesta = await API.get(
            '/instituciones?pagina=1&limite=5'
        );

        const instituciones =
            respuesta.instituciones || [];

        if (instituciones.length === 0) {

            tabla.innerHTML = `
                <tr>
                    <td colspan="6">

                        <div class="mensaje-vacio">

                            <i class="bi bi-inbox"></i>

                            <p>
                                No hay instituciones registradas.
                            </p>

                            <a
                                href="registrar.html"
                                class="btn btn-primary btn-sm">

                                Registrar institución

                            </a>

                        </div>

                    </td>
                </tr>
            `;

            return;

        }

        tabla.innerHTML = instituciones.map(
            institucion => {

                const id = encodeURIComponent(
                    institucion.id_institucion
                );

                return `
                    <tr>

                        <td class="fw-semibold">

                            ${escaparHTML(
                                institucion.nombre
                            )}

                        </td>

                        <td>

                            ${escaparHTML(
                                institucion.nit || 'No registrado'
                            )}

                        </td>

                        <td>

                            ${escaparHTML(
                                institucion.tipo
                            )}

                        </td>

                        <td>

                            ${escaparHTML(
                                institucion.municipio
                            )}

                        </td>

                        <td>

                            ${mostrarEstado(
                                institucion.estado
                            )}

                        </td>

                        <td>

                            <a
                                href="detalle.html?id=${id}"
                                class="btn btn-primary btn-sm">

                                <i class="bi bi-eye"></i>

                                Ver detalle

                            </a>

                        </td>

                    </tr>
                `;

            }

        ).join('');

    } catch (error) {

        tabla.innerHTML = `
            <tr>

                <td colspan="6"
                    class="text-center text-danger py-4">

                    ${escaparHTML(error.message)}

                </td>

            </tr>
        `;

    }

}

// Verificar estado del microservicio
async function cargarEstadoServidor() {

    const servidor = document.getElementById(
        'estado-servidor'
    );

    const baseDatos = document.getElementById(
        'estado-base-datos'
    );

    try {

        const respuesta = await fetch('/api/estado', {
            headers: {
                Accept: 'application/json'
            }
        });

        const datos = await respuesta.json();

        servidor.textContent =
            datos.servidor || 'Desconocido';

        baseDatos.textContent =
            datos.base_datos || 'Desconocida';

        servidor.className =
            datos.servidor === 'Activo'
                ? 'text-success'
                : 'text-danger';

        baseDatos.className =
            datos.base_datos === 'Conectada'
                ? 'text-success'
                : 'text-danger';

    } catch {

        servidor.textContent = 'No disponible';

        servidor.className = 'text-danger';

        baseDatos.textContent = 'Sin verificar';

        baseDatos.className = 'text-secondary';

    }

}

// Inicializar panel principal
document.addEventListener(
    'DOMContentLoaded',
    async () => {

        if (!verificarSesion()) {

            return;

        }

        cargarBienvenida();

        await Promise.allSettled([
            cargarEstadisticas(),
            cargarInstituciones(),
            cargarEstadoServidor()
        ]);

    }
);
