-- Database initialization script
-- Run this to create all tables and indexes

-- Drop tables if they exist (for clean setup)
DROP TABLE IF EXISTS payment_attempts CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS holds CASCADE;
DROP TABLE IF EXISTS seat_statuses CASCADE;
DROP TABLE IF EXISTS price_tiers CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS seats CASCADE;
DROP TABLE IF EXISTS venues CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS queue_entries CASCADE;

-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('USER', 'ADMIN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- Venues table
CREATE TABLE venues (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  layout JSONB NOT NULL, -- {sections: [{name, rows, seatsPerRow}]}
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seats table
CREATE TABLE seats (
  id SERIAL PRIMARY KEY,
  venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  section VARCHAR(50) NOT NULL,
  row_number VARCHAR(10) NOT NULL,
  seat_number VARCHAR(10) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(venue_id, section, row_number, seat_number)
);

CREATE INDEX idx_seats_venue ON seats(venue_id);

-- Events table
CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('EN_VENTA', 'AGOTADO', 'EN_ESPERA')),
  high_demand BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_venue ON events(venue_id);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_start_at ON events(start_at);

-- Price tiers table
CREATE TABLE price_tiers (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  section VARCHAR(50) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, section)
);

CREATE INDEX idx_price_tiers_event ON price_tiers(event_id);

-- Seat statuses table (tickets)
CREATE TABLE seat_statuses (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  seat_id INTEGER NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('AVAILABLE', 'HELD', 'SOLD')),
  hold_id INTEGER,
  order_id INTEGER,
  version INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, seat_id)
);

CREATE INDEX idx_seat_statuses_event ON seat_statuses(event_id);
CREATE INDEX idx_seat_statuses_status ON seat_statuses(status);
CREATE INDEX idx_seat_statuses_hold ON seat_statuses(hold_id) WHERE hold_id IS NOT NULL;
CREATE INDEX idx_seat_statuses_order ON seat_statuses(order_id) WHERE order_id IS NOT NULL;

-- Holds table
CREATE TABLE holds (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seat_ids INTEGER[] NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_holds_event ON holds(event_id);
CREATE INDEX idx_holds_user ON holds(user_id);
CREATE INDEX idx_holds_expires ON holds(expires_at);

-- Orders table
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  hold_id INTEGER REFERENCES holds(id) ON DELETE SET NULL,
  total DECIMAL(10, 2) NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'EXPIRED')),
  idempotency_key VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  UNIQUE(user_id, event_id, idempotency_key)
);

CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_event ON orders(event_id);
CREATE INDEX idx_orders_hold ON orders(hold_id) WHERE hold_id IS NOT NULL;
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_idempotency ON orders(idempotency_key);

-- Payment attempts table
CREATE TABLE payment_attempts (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('INIT', 'PROCESSING', 'SUCCESS', 'FAIL')),
  provider_ref VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payment_attempts_order ON payment_attempts(order_id);

-- Queue entries table
CREATE TABLE queue_entries (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  admitted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  queue_token VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

CREATE INDEX idx_queue_entries_event ON queue_entries(event_id);
CREATE INDEX idx_queue_entries_user ON queue_entries(user_id);
CREATE INDEX idx_queue_entries_position ON queue_entries(position);
CREATE INDEX idx_queue_entries_token ON queue_entries(queue_token) WHERE queue_token IS NOT NULL;

-- Add foreign key to seat_statuses
ALTER TABLE seat_statuses
  ADD CONSTRAINT fk_seat_statuses_hold FOREIGN KEY (hold_id) REFERENCES holds(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_seat_statuses_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;

-- Insert default admin user (password: admin123)
INSERT INTO users (name, email, password_hash, role)
VALUES ('Admin', 'admin@boleteria.com', '$2b$10$rKqP0x5QJ5YJ5YJ5YJ5YJuOZx5QJ5YJ5YJ5YJ5YJ5YJ5YJ5YJ5YJe', 'ADMIN');
