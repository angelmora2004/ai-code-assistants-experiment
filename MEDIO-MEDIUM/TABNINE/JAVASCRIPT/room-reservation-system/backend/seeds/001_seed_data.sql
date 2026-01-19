
-- Clear existing data (in reverse order of dependencies)
DELETE FROM reservations;
DELETE FROM rooms;
DELETE FROM users;

-- Reset sequences
ALTER SEQUENCE users_id_seq RESTART WITH 1;
ALTER SEQUENCE rooms_id_seq RESTART WITH 1;
ALTER SEQUENCE reservations_id_seq RESTART WITH 1;

-- Insert users
-- Password for all users: "password123" (hashed with bcrypt, 10 rounds)
INSERT INTO users (name, email, password_hash, role) VALUES
('Admin User', 'admin@example.com', '$2b$10$rKvVJkN7mYZ8yGxLxJ5pXeqYqZQJXxJ5pXeqYqZQJXxJ5pXeqYqZQ', 'ADMIN'),
('John Doe', 'john@example.com', '$2b$10$rKvVJkN7mYZ8yGxLxJ5pXeqYqZQJXxJ5pXeqYqZQJXxJ5pXeqYqZQ', 'USER'),
('Jane Smith', 'jane@example.com', '$2b$10$rKvVJkN7mYZ8yGxLxJ5pXeqYqZQJXxJ5pXeqYqZQJXxJ5pXeqYqZQ', 'USER');

-- Insert rooms
INSERT INTO rooms (name, capacity, is_available, resources) VALUES
('Conference Room A', 10, true, '["Projector", "Whiteboard", "Video Conference"]'::jsonb),
('Conference Room B', 6, true, '["TV Screen", "Whiteboard"]'::jsonb),
('Meeting Room 1', 4, true, '["Whiteboard"]'::jsonb),
('Training Room', 20, true, '["Projector", "Sound System", "Microphones", "Whiteboard"]'::jsonb);

-- Insert sample reservations (using UTC times)
-- Today's date at 09:00 UTC
INSERT INTO reservations (room_id, user_id, start_time, end_time, status) VALUES
(1, 2, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '9 hours', 
       DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '10 hours', 'CONFIRMED'),
(1, 3, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '14 hours', 
       DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '16 hours', 'CONFIRMED'),
(2, 2, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '10 hours', 
       DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '11 hours', 'CANCELLED');

-- Tomorrow's reservations
INSERT INTO reservations (room_id, user_id, start_time, end_time, status) VALUES
(1, 3, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '1 day' + INTERVAL '9 hours', 
       DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '1 day' + INTERVAL '11 hours', 'CONFIRMED'),
(3, 3, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '1 day' + INTERVAL '13 hours', 
       DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') + INTERVAL '1 day' + INTERVAL '15 hours', 'CONFIRMED');

-- Past reservation (yesterday, cancelled)
INSERT INTO reservations (room_id, user_id, start_time, end_time, status) VALUES
(2, 2, DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') - INTERVAL '1 day' + INTERVAL '10 hours', 
       DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') - INTERVAL '1 day' + INTERVAL '12 hours', 'CANCELLED');