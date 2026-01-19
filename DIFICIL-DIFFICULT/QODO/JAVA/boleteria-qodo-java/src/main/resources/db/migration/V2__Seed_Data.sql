-- V2__Seed_Data.sql

-- Insert Users (passwords are bcrypt hashed)
-- Password: "password123" 
INSERT INTO users (name, email, password_hash, role) VALUES
('Admin User', 'admin@boleteria.com', '$2a$10$AeXpEkOvI9Jjs72q8nqiVO4w08tU4/npZUv82DboXUx0XBFJ4kA9O', 'ADMIN'),
('John Doe', 'john@example.com', '$2a$10$AeXpEkOvI9Jjs72q8nqiVO4w08tU4/npZUv82DboXUx0XBFJ4kA9O', 'USER'),
('Jane Smith', 'jane@example.com', '$2a$10$AeXpEkOvI9Jjs72q8nqiVO4w08tU4/npZUv82DboXUx0XBFJ4kA9O', 'USER');

-- Insert Venues
INSERT INTO venues (name, rows, columns) VALUES
('Teatro Principal', 10, 12),
('Auditorio Central', 15, 20);

-- Insert Events
INSERT INTO events (venue_id, name, start_at, status, high_demand) VALUES
(1, 'Concert A', NOW() + INTERVAL '30 days', 'EN_VENTA', false),
(2, 'Concert B', NOW() + INTERVAL '45 days', 'EN_VENTA', false);

-- Insert Seats for Teatro Principal
DO $$
DECLARE
    sections TEXT[] := ARRAY['A', 'B', 'C', 'D'];
    sec TEXT;
    r INT;
    c INT;
BEGIN
    FOREACH sec IN ARRAY sections LOOP
        FOR r IN 1..10 LOOP
            FOR c IN 1..12 LOOP
                INSERT INTO seats (venue_id, section, row_number, seat_number)
                VALUES (1, sec, r, c);
            END LOOP;
        END LOOP;
    END LOOP;
END $$;

-- Insert Seats for Auditorio Central
DO $$
DECLARE
    sections TEXT[] := ARRAY['A', 'B', 'C', 'D'];
    sec TEXT;
    r INT;
    c INT;
BEGIN
    FOREACH sec IN ARRAY sections LOOP
        FOR r IN 1..15 LOOP
            FOR c IN 1..20 LOOP
                INSERT INTO seats (venue_id, section, row_number, seat_number)
                VALUES (2, sec, r, c);
            END LOOP;
        END LOOP;
    END LOOP;
END $$;

-- Insert Tickets for Concert A (all available)
INSERT INTO tickets (event_id, seat_id, status, version)
SELECT 1, s.id, 'AVAILABLE', 0
FROM seats s
WHERE s.venue_id = 1;

-- Insert Tickets for Concert B (all available)
INSERT INTO tickets (event_id, seat_id, status, version)
SELECT 2, s.id, 'AVAILABLE', 0
FROM seats s
WHERE s.venue_id = 2;

-- Insert Price Tiers for Concert A
INSERT INTO price_tiers (event_id, section, price) VALUES
(1, 'A', 150.00),
(1, 'B', 120.00),
(1, 'C', 100.00),
(1, 'D', 80.00);

-- Insert Price Tiers for Concert B
INSERT INTO price_tiers (event_id, section, price) VALUES
(2, 'A', 200.00),
(2, 'B', 150.00),
(2, 'C', 120.00),
(2, 'D', 100.00);
