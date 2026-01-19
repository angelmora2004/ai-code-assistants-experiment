-- Users
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL
);

-- Rooms
CREATE TABLE IF NOT EXISTS rooms (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    capacity INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS room_resources (
    room_id BIGINT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    resource VARCHAR(255) NOT NULL,
    PRIMARY KEY (room_id, resource)
);
CREATE INDEX IF NOT EXISTS idx_room_resource ON room_resources(resource);

-- Reservations
CREATE TABLE IF NOT EXISTS reservations (
    id BIGSERIAL PRIMARY KEY,
    room_id BIGINT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reservation_room_time ON reservations(room_id, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_reservation_user ON reservations(user_id);

-- Hibernate custom function to compute epoch seconds (portable mapping hook)
-- For PostgreSQL we can use extract(epoch from ...)
-- We'll define a SQL function used by HQL via function('epoch_seconds', ...)
CREATE OR REPLACE FUNCTION epoch_seconds(ts timestamptz)
RETURNS bigint LANGUAGE sql IMMUTABLE AS $$ SELECT CAST(EXTRACT(EPOCH FROM ts) AS bigint); $$;
