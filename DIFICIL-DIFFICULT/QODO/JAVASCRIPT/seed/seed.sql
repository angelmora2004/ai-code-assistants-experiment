-- Seed users, venue, seats, events, price tiers, and initial seat_status
-- WARNING: Idempotent upsert-ish seed using ON CONFLICT where possible

-- Users
INSERT INTO app_user (id, name, email, password_hash, role)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'Admin', 'admin@example.com', '$2a$10$N3y3bNfQXz2szzbZk9jI3u7z2nJ0FQuTkXm0eXnX4o4CjN0ZGRb2a', 'ADMIN'), -- password: admin123
  ('00000000-0000-0000-0000-000000000002', 'Alice', 'alice@example.com', '$2a$10$2u3G4n2G4Y3YlGq1W6I69.mNyoKTu0C1m7mI6zvXlqUQbqE3A5p0S', 'USER'), -- password: alice123
  ('00000000-0000-0000-0000-000000000003', 'Bob', 'bob@example.com', '$2a$10$2u3G4n2G4Y3YlGq1W6I69.mNyoKTu0C1m7mI6zvXlqUQbqE3A5p0S', 'USER') -- password: alice123
ON CONFLICT (id) DO NOTHING;

-- Venue
INSERT INTO venue (id, name, layout)
VALUES (
  '10000000-0000-0000-0000-000000000000',
  'Gran Arena',
  '{"sections": [
    {"name": "A", "rows": 10, "cols": 20},
    {"name": "B", "rows": 10, "cols": 20},
    {"name": "C", "rows": 10, "cols": 20}
  ]}'::jsonb
) ON CONFLICT (id) DO NOTHING;

-- Seats for venue
DO $$
DECLARE
  sec text;
  r int;
  c int;
BEGIN
  FOR sec IN SELECT s->>'name' FROM jsonb_array_elements((SELECT layout->'sections' FROM venue WHERE id='10000000-0000-0000-0000-000000000000')) s LOOP
    FOR r IN 1..10 LOOP
      FOR c IN 1..20 LOOP
        BEGIN
          INSERT INTO seat (id, venue_id, section, row, number)
          VALUES (gen_random_uuid(), '10000000-0000-0000-0000-000000000000', sec, r, c);
        EXCEPTION WHEN unique_violation THEN
          -- do nothing
        END;
      END LOOP;
    END LOOP;
  END LOOP;
END$$;

-- Events
INSERT INTO event (id, venue_id, name, start_at, status, high_demand)
VALUES
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000000', 'Concierto Rock', NOW() AT TIME ZONE 'UTC' + INTERVAL '7 days', 'EN VENTA', false),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000000', 'Festival VIP', NOW() AT TIME ZONE 'UTC' + INTERVAL '30 days', 'EN VENTA', true)
ON CONFLICT (id) DO NOTHING;

-- Price tiers
INSERT INTO price_tier (id, event_id, section, price)
VALUES
  (gen_random_uuid(), '20000000-0000-0000-0000-000000000001', 'A', 120.00),
  (gen_random_uuid(), '20000000-0000-0000-0000-000000000001', 'B', 80.00),
  (gen_random_uuid(), '20000000-0000-0000-0000-000000000001', 'C', 50.00),
  (gen_random_uuid(), '20000000-0000-0000-0000-000000000002', 'A', 220.00),
  (gen_random_uuid(), '20000000-0000-0000-0000-000000000002', 'B', 160.00),
  (gen_random_uuid(), '20000000-0000-0000-0000-000000000002', 'C', 100.00)
ON CONFLICT DO NOTHING;

-- Initialize seat_status per event
DO $$
DECLARE s_row record;
BEGIN
  FOR s_row IN SELECT id FROM seat WHERE venue_id='10000000-0000-0000-0000-000000000000' LOOP
    BEGIN
      INSERT INTO seat_status (id, event_id, seat_id, status, version)
      VALUES (gen_random_uuid(), '20000000-0000-0000-0000-000000000001', s_row.id, 'AVAILABLE', 0);
    EXCEPTION WHEN unique_violation THEN END;
    BEGIN
      INSERT INTO seat_status (id, event_id, seat_id, status, version)
      VALUES (gen_random_uuid(), '20000000-0000-0000-0000-000000000002', s_row.id, 'AVAILABLE', 0);
    EXCEPTION WHEN unique_violation THEN END;
  END LOOP;
END$$;
