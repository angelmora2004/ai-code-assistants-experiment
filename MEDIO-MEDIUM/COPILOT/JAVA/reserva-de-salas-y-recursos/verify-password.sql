-- Verificar el hash actual y su longitud
SELECT 
    id, 
    name, 
    email, 
    password_hash,
    LENGTH(password_hash) as hash_length,
    LENGTH(TRIM(password_hash)) as trimmed_length
FROM users;

-- Actualizar con el hash correcto (por si acaso está corrupto)
UPDATE users 
SET password_hash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'
WHERE email IN ('admin@example.com', 'user@example.com');

-- Verificar de nuevo
SELECT 
    id, 
    name, 
    email, 
    LEFT(password_hash, 30) as hash_start,
    LENGTH(password_hash) as hash_length
FROM users;
