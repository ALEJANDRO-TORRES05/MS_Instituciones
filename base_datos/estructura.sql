
CREATE DATABASE IF NOT EXISTS ms_instituciones
CHARACTER SET utf8mb4
COLLATE utf8mb4_0900_ai_ci;

USE ms_instituciones;

-- Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    usuario VARCHAR(60) NOT NULL UNIQUE,
    correo VARCHAR(150) NOT NULL UNIQUE,
    contrasena VARCHAR(255) NOT NULL,
    rol ENUM(
        'Administrador',
        'Ejecutivo',
        'Consulta',
        'Servicio'
    ) NOT NULL DEFAULT 'Consulta',
    estado TINYINT(1) NOT NULL DEFAULT 1,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


-- Instituciones
CREATE TABLE IF NOT EXISTS instituciones (
    id_institucion INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(200) NOT NULL,
    nit VARCHAR(25) UNIQUE,
    tipo VARCHAR(100) NOT NULL,
    departamento VARCHAR(100) NOT NULL,
    municipio VARCHAR(100) NOT NULL,
    direccion VARCHAR(200),
    telefono VARCHAR(30),
    correo VARCHAR(150),
    sitio_web VARCHAR(255),
    estado ENUM(
        'Pendiente',
        'Activa',
        'Inactiva'
    ) NOT NULL DEFAULT 'Pendiente',
    registrado_por INT UNSIGNED NOT NULL,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT uq_institucion
        UNIQUE (nombre, departamento, municipio),

    CONSTRAINT fk_institucion_usuario
        FOREIGN KEY (registrado_por)
        REFERENCES usuarios(id_usuario)
        ON DELETE RESTRICT,

    INDEX idx_institucion_nombre (nombre),
    INDEX idx_institucion_tipo (tipo),
    INDEX idx_institucion_estado (estado),
    INDEX idx_institucion_ubicacion (departamento, municipio),

    CHECK (CHAR_LENGTH(TRIM(nombre)) > 0),
    CHECK (CHAR_LENGTH(TRIM(tipo)) > 0),
    CHECK (CHAR_LENGTH(TRIM(departamento)) > 0),
    CHECK (CHAR_LENGTH(TRIM(municipio)) > 0)
) ENGINE=InnoDB;


-- Funcionarios
CREATE TABLE IF NOT EXISTS funcionarios (
    id_funcionario INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_institucion INT UNSIGNED NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    cargo VARCHAR(120) NOT NULL,
    correo VARCHAR(150),
    telefono VARCHAR(30),
    vigente TINYINT(1) NOT NULL DEFAULT 1,
    fecha_inicio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_fin DATETIME DEFAULT NULL,
    registrado_por INT UNSIGNED NOT NULL,

    contacto_vigente INT UNSIGNED
        GENERATED ALWAYS AS (
            CASE
                WHEN vigente = 1 THEN id_institucion
                ELSE NULL
            END
        ) STORED,

    CONSTRAINT uq_contacto_vigente
        UNIQUE (contacto_vigente),

    CONSTRAINT uq_funcionario_institucion
        UNIQUE (id_institucion, id_funcionario),

    CONSTRAINT fk_funcionario_institucion
        FOREIGN KEY (id_institucion)
        REFERENCES instituciones(id_institucion)
        ON DELETE RESTRICT,

    CONSTRAINT fk_funcionario_usuario
        FOREIGN KEY (registrado_por)
        REFERENCES usuarios(id_usuario)
        ON DELETE RESTRICT,

    INDEX idx_funcionario_institucion (id_institucion),

    CHECK (vigente IN (0, 1)),
    CHECK (CHAR_LENGTH(TRIM(nombre)) > 0),
    CHECK (CHAR_LENGTH(TRIM(cargo)) > 0),

    CHECK (
        (vigente = 1 AND fecha_fin IS NULL)
        OR
        (vigente = 0 AND fecha_fin IS NOT NULL)
    ),

    CHECK (
        fecha_fin IS NULL OR fecha_fin >= fecha_inicio
    )
) ENGINE=InnoDB;


-- Historial de contactos
CREATE TABLE IF NOT EXISTS historial_contactos (
    id_historial INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_institucion INT UNSIGNED NOT NULL,
    id_funcionario_anterior INT UNSIGNED NOT NULL,
    id_funcionario_nuevo INT UNSIGNED NOT NULL,
    motivo VARCHAR(255),
    realizado_por INT UNSIGNED NOT NULL,
    fecha_cambio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_historial_institucion
        FOREIGN KEY (id_institucion)
        REFERENCES instituciones(id_institucion)
        ON DELETE RESTRICT,

    CONSTRAINT fk_historial_anterior
        FOREIGN KEY (id_institucion, id_funcionario_anterior)
        REFERENCES funcionarios(id_institucion, id_funcionario)
        ON DELETE RESTRICT,

    CONSTRAINT fk_historial_nuevo
        FOREIGN KEY (id_institucion, id_funcionario_nuevo)
        REFERENCES funcionarios(id_institucion, id_funcionario)
        ON DELETE RESTRICT,

    CONSTRAINT fk_historial_usuario
        FOREIGN KEY (realizado_por)
        REFERENCES usuarios(id_usuario)
        ON DELETE RESTRICT,

    INDEX idx_historial_fecha (fecha_cambio),

    CHECK (id_funcionario_anterior <> id_funcionario_nuevo)
) ENGINE=InnoDB;


-- Eventos de integración
CREATE TABLE IF NOT EXISTS eventos (
    id_evento BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    identificador CHAR(36) NOT NULL UNIQUE,
    id_institucion INT UNSIGNED NOT NULL,
    id_funcionario INT UNSIGNED NOT NULL,

    tipo_evento ENUM(
        'INSTITUCION_ACTIVA',
        'CONTACTO_CAMBIADO'
    ) NOT NULL,

    contenido JSON NOT NULL,

    estado_envio ENUM(
        'Pendiente',
        'Publicado',
        'Error'
    ) NOT NULL DEFAULT 'Pendiente',

    intentos INT UNSIGNED NOT NULL DEFAULT 0,
    ultimo_error TEXT,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_envio DATETIME DEFAULT NULL,

    CONSTRAINT fk_evento_institucion
        FOREIGN KEY (id_institucion)
        REFERENCES instituciones(id_institucion)
        ON DELETE RESTRICT,

    CONSTRAINT fk_evento_funcionario
        FOREIGN KEY (id_institucion, id_funcionario)
        REFERENCES funcionarios(id_institucion, id_funcionario)
        ON DELETE RESTRICT,

    INDEX idx_evento_estado (estado_envio, fecha_creacion),
    INDEX idx_evento_tipo (tipo_evento)
) ENGINE=InnoDB;
