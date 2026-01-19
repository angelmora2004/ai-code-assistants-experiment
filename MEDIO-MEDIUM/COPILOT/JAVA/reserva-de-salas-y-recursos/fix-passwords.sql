-- Script para actualizar las contraseñas de los usuarios
-- Este script regenera los hashes de BCrypt usando la aplicación Java

-- Primero, eliminamos los usuarios existentes
DELETE FROM reservations WHERE user_id IN (1, 2);
DELETE FROM users WHERE email IN ('admin@example.com', 'user@example.com');

-- Nota: Ejecuta primero GeneratePasswordHash.java para obtener los hashes correctos
-- Luego actualiza estos INSERT con los hashes generados

-- Placeholder - reemplazar con hash generado por Java
-- INSERT INTO users (name, email, password_hash, role) VALUES
-- ('Admin User', 'admin@example.com', 'HASH_AQUI', 'ADMIN');
-- ('John Doe', 'user@example.com', 'HASH_AQUI', 'USER');
