-- Queue entries table
CREATE TABLE queue_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  admitted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

CREATE INDEX idx_queue_event_position ON queue_entries(event_id, position) WHERE admitted_at IS NULL;
CREATE INDEX idx_queue_expires ON queue_entries(expires_at) WHERE admitted_at IS NOT NULL;

-- Payment attempts table
CREATE TABLE payment_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('INIT', 'PROCESSING', 'SUCCESS', 'FAIL')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_payment_order ON payment_attempts(order_id);
CREATE INDEX idx_payment_status ON payment_attempts(status);