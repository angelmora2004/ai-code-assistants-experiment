-- Passwords are 'password' hashed with BCrypt (cost 10)
-- Admin user: admin@example.com / password
INSERT INTO users (name, email, password_hash, role) VALUES
('Admin User', 'admin@example.com', '$2a$10$L7uqCQaDPMUdQ7ExlvhrCeiPjoAESVYWQqyXqd1yZvOECZxJ7dxHq', 'ADMIN');

-- Regular user: user@example.com / password
INSERT INTO users (name, email, password_hash, role) VALUES
('Regular User', 'user@example.com', '$2a$10$L7uqCQaDPMUdQ7ExlvhrCeiPjoAESVYWQqyXqd1yZvOECZxJ7dxHq', 'USER');

-- Usuarios adicionales de ejemplo
-- Contraseña para todos: 'password' (encriptada con BCrypt)
INSERT INTO users (name, email, password_hash, role) VALUES
('Juan Pérez', 'juan.perez@example.com', '$2a$10$L7uqCQaDPMUdQ7ExlvhrCeiPjoAESVYWQqyXqd1yZvOECZxJ7dxHq', 'USER'),
('Ana García', 'ana.garcia@example.com', '$2a$10$L7uqCQaDPMUdQ7ExlvhrCeiPjoAESVYWQqyXqd1yZvOECZxJ7dxHq', 'USER');

-- Insertar salas de ejemplo
INSERT INTO rooms (name, capacity, resources) VALUES
('Sala de Conferencias A', 20, ARRAY['proyector', 'pizarra', 'wifi']),
('Sala de Reuniones B', 8, ARRAY['pizarra', 'teleconferencia']),
('Oficina Privada C', 4, ARRAY['wifi']),
('Sala de Conferencias Grande', 50, ARRAY['proyector', 'pizarra digital', 'sistema de sonido', 'wifi']),
('Sala de Reuniones Pequeña', 8, ARRAY['pizarra', 'wifi']),
('Espacio Creativo', 20, ARRAY['puffs', 'pizarra de corcho', 'wifi']);

-- Example reservations
-- Note: Timestamps are in UTC (ISO 8601 format)
-- Using user_id = 2 (Regular User) and room_id = 1 (Sala de Conferencias A)
INSERT INTO reservations (user_id, room_id, start_time, end_time, status) VALUES
(2, 1, NOW() AT TIME ZONE 'utc' + INTERVAL '1 day' + INTERVAL '9 hours', NOW() AT TIME ZONE 'utc' + INTERVAL '1 day' + INTERVAL '11 hours', 'CONFIRMED'),
(3, 2, NOW() AT TIME ZONE 'utc' + INTERVAL '2 days' + INTERVAL '14 hours', NOW() AT TIME ZONE 'utc' + INTERVAL '2 days' + INTERVAL '15 hours', 'PENDING'),
(4, 3, NOW() AT TIME ZONE 'utc' + INTERVAL '3 days' + INTERVAL '10 hours', NOW() AT TIME ZONE 'utc' + INTERVAL '3 days' + INTERVAL '12 hours', 'CONFIRMED');
