-- Users
CREATE TABLE IF NOT EXISTS app_user (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('USER','ADMIN'))
);

-- Venues and seats
CREATE TABLE IF NOT EXISTS venue (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  layout jsonb NOT NULL -- {sections:[{name, rows, cols}]}
);

CREATE TABLE IF NOT EXISTS seat (
  id uuid PRIMARY KEY,
  venue_id uuid NOT NULL REFERENCES venue(id) ON DELETE CASCADE,
  section text NOT NULL,
  row int NOT NULL,
  number int NOT NULL,
  UNIQUE(venue_id, section, row, number)
);

-- Events and pricing
CREATE TABLE IF NOT EXISTS event (
  id uuid PRIMARY KEY,
  venue_id uuid NOT NULL REFERENCES venue(id) ON DELETE RESTRICT,
  name text NOT NULL,
  start_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('EN VENTA','AGOTADO','EN ESPERA')),
  high_demand boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS price_tier (
  id uuid PRIMARY KEY,
  event_id uuid NOT NULL REFERENCES event(id) ON DELETE CASCADE,
  section text NOT NULL,
  price numeric(10,2) NOT NULL,
  UNIQUE(event_id, section)
);

-- Seat status per event with optimistic locking
CREATE TABLE IF NOT EXISTS seat_status (
  id uuid PRIMARY KEY,
  event_id uuid NOT NULL REFERENCES event(id) ON DELETE CASCADE,
  seat_id uuid NOT NULL REFERENCES seat(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('AVAILABLE','HELD','SOLD')),
  hold_id uuid NULL,
  order_id uuid NULL,
  version int NOT NULL DEFAULT 0,
  UNIQUE(event_id, seat_id)
);
CREATE INDEX IF NOT EXISTS idx_seat_status_event ON seat_status(event_id);
CREATE INDEX IF NOT EXISTS idx_seat_status_event_status ON seat_status(event_id, status);
CREATE INDEX IF NOT EXISTS idx_seat_status_hold ON seat_status(hold_id);
CREATE INDEX IF NOT EXISTS idx_seat_status_order ON seat_status(order_id);

-- Holds
CREATE TABLE IF NOT EXISTS hold (
  id uuid PRIMARY KEY,
  event_id uuid NOT NULL REFERENCES event(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  seats uuid[] NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_hold_event ON hold(event_id);
CREATE INDEX IF NOT EXISTS idx_hold_expires ON hold(expires_at);

-- Orders and payments
CREATE TABLE IF NOT EXISTS "order" (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES event(id) ON DELETE CASCADE,
  total numeric(10,2) NOT NULL,
  status text NOT NULL CHECK (status IN ('PENDING','PAID','FAILED','EXPIRED')),
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL,
  paid_at timestamptz NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_order_idem ON "order"(user_id, event_id, idempotency_key);

CREATE TABLE IF NOT EXISTS payment_attempt (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES "order"(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('INIT','PROCESSING','SUCCESS','FAIL')),
  provider_ref text NULL,
  created_at timestamptz NOT NULL
);

-- Queue entries
CREATE TABLE IF NOT EXISTS queue_entry (
  id uuid PRIMARY KEY,
  event_id uuid NOT NULL REFERENCES event(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  position bigint NOT NULL,
  admitted_at timestamptz NULL,
  expires_at timestamptz NULL
);
CREATE INDEX IF NOT EXISTS idx_queue_event ON queue_entry(event_id);
CREATE INDEX IF NOT EXISTS idx_queue_admitted ON queue_entry(event_id, admitted_at);
