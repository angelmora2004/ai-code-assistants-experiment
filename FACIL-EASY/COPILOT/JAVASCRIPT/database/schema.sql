-- Crear base de datos
CREATE DATABASE gestion_estudiantes;

-- Conectar a la base de datos
\c gestion_estudiantes;

-- Tabla de estudiantes
CREATE TABLE IF NOT EXISTS estudiantes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(100) UNIQUE NOT NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de notas
CREATE TABLE IF NOT EXISTS notas (
    id SERIAL PRIMARY KEY,
    estudiante_id INTEGER NOT NULL REFERENCES estudiantes(id) ON DELETE CASCADE,
    nota DECIMAL(5,2) NOT NULL CHECK (nota >= 0 AND nota <= 100),
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para mejorar rendimiento
CREATE INDEX idx_estudiante_id ON notas(estudiante_id);
CREATE INDEX idx_estudiante_correo ON estudiantes(correo);

-- Vista para calcular promedios
CREATE OR REPLACE VIEW estudiantes_con_promedio AS
SELECT 
    e.id,
    e.nombre,
    e.correo,
    e.fecha_creacion,
    COALESCE(AVG(n.nota), 0) as promedio,
    COUNT(n.id) as cantidad_notas
FROM 
    estudiantes e
    LEFT JOIN notas n ON e.id = n.estudiante_id
GROUP BY 
    e.id, e.nombre, e.correo, e.fecha_creacion;
