-- Seed initial data
INSERT INTO users(name, email, password_hash, role) VALUES
    ('Admin', 'admin@example.com', '$2a$10$AeN3TS/a1wMMKvzEU8ZaZuGk61ZpMENTupimLHZh/YhiyCaHHveI2', 'ADMIN')
    ON CONFLICT (email) DO NOTHING;
-- password: admin123
INSERT INTO users(name, email, password_hash, role) VALUES
    ('User', 'user@example.com', '$2a$10$AMhwB.W3kJiUeEFDWrPsIelet5RSgDOk4eo3j6XOZTJpC/gnJVrLK', 'USER')
    ON CONFLICT (email) DO NOTHING;
-- password: user123

INSERT INTO rooms(name, capacity) VALUES ('Sala Norte', 10) ON CONFLICT DO NOTHING;
INSERT INTO rooms(name, capacity) VALUES ('Sala Sur', 20) ON CONFLICT DO NOTHING;

-- Attach some resources
INSERT INTO room_resources(room_id, resource) SELECT id, 'TV' FROM rooms WHERE name='Sala Norte' ON CONFLICT DO NOTHING;
INSERT INTO room_resources(room_id, resource) SELECT id, 'Whiteboard' FROM rooms WHERE name='Sala Norte' ON CONFLICT DO NOTHING;
INSERT INTO room_resources(room_id, resource) SELECT id, 'Projector' FROM rooms WHERE name='Sala Sur' ON CONFLICT DO NOTHING;

-- Example reservations (today UTC between 10:00-11:00 and 15:00-16:00)
DO $$
DECLARE
  today DATE := (now() at time zone 'utc')::date;
  start1 TIMESTAMPTZ := (today + time '10:00') at time zone 'utc';
  end1   TIMESTAMPTZ := (today + time '11:00') at time zone 'utc';
  start2 TIMESTAMPTZ := (today + time '15:00') at time zone 'utc';
  end2   TIMESTAMPTZ := (today + time '16:00') at time zone 'utc';
  uid BIGINT;
  rid BIGINT;
BEGIN
  SELECT id INTO uid FROM users WHERE email='user@example.com';
  SELECT id INTO rid FROM rooms WHERE name='Sala Norte';
  IF uid IS NOT NULL AND rid IS NOT NULL THEN
    INSERT INTO reservations(room_id, user_id, start_time, end_time, status) VALUES (rid, uid, start1, end1, 'CONFIRMED')
      ON CONFLICT DO NOTHING;
    INSERT INTO reservations(room_id, user_id, start_time, end_time, status) VALUES (rid, uid, start2, end2, 'CONFIRMED')
      ON CONFLICT DO NOTHING;
  END IF;
END $$;
