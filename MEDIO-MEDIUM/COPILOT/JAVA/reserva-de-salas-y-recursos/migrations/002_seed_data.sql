-- Seed data for testing
-- Password for all users: "password123"
-- Hash generated with BCrypt (cost factor 10): $2a$10$f4Dmr6MAGrMwBU7ElssnVOMyh2GZusxNcJjrkRtDqe7YMn9vi5u26

-- Insert admin user (admin@example.com / password123)
INSERT INTO users (name, email, password_hash, role) VALUES
('Admin User', 'admin@example.com', '$2a$10$f4Dmr6MAGrMwBU7ElssnVOMyh2GZusxNcJjrkRtDqe7YMn9vi5u26', 'ADMIN');

-- Insert regular user (user@example.com / password123)
INSERT INTO users (name, email, password_hash, role) VALUES
('John Doe', 'user@example.com', '$2a$10$f4Dmr6MAGrMwBU7ElssnVOMyh2GZusxNcJjrkRtDqe7YMn9vi5u26', 'USER');

-- Insert sample rooms
INSERT INTO rooms (name, capacity, resources) VALUES
('Sala de Conferencias A', 20, ARRAY['Proyector', 'Pizarra', 'WiFi', 'Videoconferencia']),
('Sala de Reuniones B', 8, ARRAY['Pizarra', 'WiFi', 'TV']),
('Sala Ejecutiva', 6, ARRAY['Proyector', 'WiFi', 'Cafetera']),
('Auditorio Principal', 100, ARRAY['Proyector', 'Sistema de Audio', 'WiFi', 'Micrófonos']);

-- Insert sample reservations (using UTC times)
-- Today at 09:00-10:00 UTC
INSERT INTO reservations (room_id, user_id, start_time, end_time, status, created_at) VALUES
(1, 2, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '9 hours', 
     DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '10 hours', 
     'CONFIRMED', NOW() AT TIME ZONE 'UTC');

-- Today at 14:00-15:30 UTC
INSERT INTO reservations (room_id, user_id, start_time, end_time, status, created_at) VALUES
(2, 2, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '14 hours', 
     DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '15 hours 30 minutes', 
     'CONFIRMED', NOW() AT TIME ZONE 'UTC');

-- Tomorrow at 10:00-12:00 UTC
INSERT INTO reservations (room_id, user_id, start_time, end_time, status, created_at) VALUES
(1, 2, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '1 day' + INTERVAL '10 hours', 
     DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '1 day' + INTERVAL '12 hours', 
     'CONFIRMED', NOW() AT TIME ZONE 'UTC');

-- Yesterday (cancelled reservation)
INSERT INTO reservations (room_id, user_id, start_time, end_time, status, created_at) VALUES
(3, 2, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') - INTERVAL '1 day' + INTERVAL '11 hours', 
     DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') - INTERVAL '1 day' + INTERVAL '12 hours', 
     'CANCELLED', NOW() AT TIME ZONE 'UTC' - INTERVAL '1 day');
