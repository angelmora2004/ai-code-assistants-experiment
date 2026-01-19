-- setup_database.sql
-- Script para crear la base de datos y usuario de PostgreSQL

-- Crear la base de datos
DROP DATABASE IF EXISTS boleteria_db;
CREATE DATABASE boleteria_db
    WITH
    ENCODING = 'UTF8'
    LOCALE = 'es_ES.UTF-8';

-- Crear el usuario
DROP USER IF EXISTS boleteria;
CREATE USER boleteria WITH ENCRYPTED PASSWORD 'postgres';

-- Otorgar permisos
ALTER USER boleteria WITH CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE boleteria_db TO boleteria;

-- Conectar a la base de datos y otorgar permisos adicionales
\c boleteria_db

GRANT USAGE ON SCHEMA public TO boleteria;
GRANT CREATE ON SCHEMA public TO boleteria;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO boleteria;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO boleteria;

-- Crear extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO boleteria;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO boleteria;

-- Mensaje de confirmación
SELECT 'Base de datos boleteria_db creada correctamente' as status;
