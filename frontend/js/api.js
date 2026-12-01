const API_URL = '/api';

const CLAVE_TOKEN = 'ms_token';
const CLAVE_USUARIO = 'ms_usuario';

// Almacenar sesión
function guardarSesion(token, usuario) {
    sessionStorage.setItem(CLAVE_TOKEN, token);

    sessionStorage.setItem(
        CLAVE_USUARIO,
        JSON.stringify(usuario)
    );
}

// Obtener token JWT
function obtenerToken() {
    return sessionStorage.getItem(CLAVE_TOKEN);
}

// Obtener usuario autenticado
function obtenerUsuario() {
    try {
        return JSON.parse(
            sessionStorage.getItem(CLAVE_USUARIO)
        );
    } catch {
        return null;
    }
}

// Eliminar sesión
function eliminarSesion() {
    sessionStorage.removeItem(CLAVE_TOKEN);
    sessionStorage.removeItem(CLAVE_USUARIO);
}

// Cerrar sesión
function cerrarSesion() {
    eliminarSesion();
    window.location.replace('index.html');
}

// Proteger páginas privadas
function verificarSesion() {
    const token = obtenerToken();
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
        cerrarSesion();
        return false;
    }

    return true;
}

// Peticiones al backend
async function peticionAPI(
    ruta,
    metodo = 'GET',
    datos = null,
    autenticada = true
) {
    const headers = {
        Accept: 'application/json'
    };

    if (datos !== null) {
        headers['Content-Type'] = 'application/json';
    }

    if (autenticada) {
        const token = obtenerToken();

        if (!token) {
            cerrarSesion();
            throw new Error('Autenticación requerida');
        }

        headers.Authorization = `Bearer ${token}`;
    }

    const opciones = {
        method: metodo,
        headers
    };

    if (datos !== null) {
        opciones.body = JSON.stringify(datos);
    }

    let respuesta;

    try {
        respuesta = await fetch(
            `${API_URL}${ruta}`,
            opciones
        );
    } catch {
        throw new Error(
            'No fue posible conectar con el servidor.'
        );
    }

    let resultado;

    try {
        resultado = await respuesta.json();
    } catch {
        resultado = {};
    }

    if (respuesta.status === 401 && autenticada) {
        cerrarSesion();

        throw new Error(
            'La sesión ha expirado.'
        );
    }

    if (!respuesta.ok) {
        const error = new Error(
            resultado.mensaje ||
            'No fue posible completar la operación.'
        );

        error.estado = respuesta.status;
        error.detalles = resultado.errores || [];

        throw error;
    }

    return resultado;
}

// Métodos disponibles
const API = {
    get(ruta, autenticada = true) {
        return peticionAPI(
            ruta,
            'GET',
            null,
            autenticada
        );
    },

    post(ruta, datos, autenticada = true) {
        return peticionAPI(
            ruta,
            'POST',
            datos,
            autenticada
        );
    },

    put(ruta, datos) {
        return peticionAPI(
            ruta,
            'PUT',
            datos
        );
    },

    patch(ruta, datos) {
        return peticionAPI(
            ruta,
            'PATCH',
            datos
        );
    }
};
