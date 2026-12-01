
USE ms_instituciones;

-- Instituciones de demostración
INSERT INTO instituciones (
    nombre,
    tipo,
    departamento,
    municipio,
    estado,
    registrado_por
)
SELECT
    datos.nombre,
    datos.tipo,
    datos.departamento,
    datos.municipio,
    'Pendiente',
    usuarios.id_usuario
FROM (
    SELECT
        'Alcaldia Municipal de Demostracion' AS nombre,
        'Alcaldia' AS tipo,
        'Boyaca' AS departamento,
        'Tunja' AS municipio

    UNION ALL

    SELECT
        'Secretaria de Educacion de Demostracion',
        'Secretaria',
        'Boyaca',
        'Duitama'

    UNION ALL

    SELECT
        'Gobernacion de Demostracion',
        'Gobernacion',
        'Putumayo',
        'Mocoa'

    UNION ALL

    SELECT
        'Instituto Publico de Demostracion',
        'Instituto',
        'Cundinamarca',
        'Bogota'

    UNION ALL

    SELECT
        'Hospital Publico de Demostracion',
        'Hospital',
        'Boyaca',
        'Sogamoso'
) AS datos
INNER JOIN usuarios
    ON usuarios.usuario = 'admin'
WHERE NOT EXISTS (
    SELECT 1
    FROM instituciones AS i
    WHERE i.nombre = datos.nombre
      AND i.departamento = datos.departamento
      AND i.municipio = datos.municipio
);
