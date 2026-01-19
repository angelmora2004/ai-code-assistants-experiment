-- Add hold_id to order to link orders to a specific hold
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS hold_id uuid NULL;
CREATE INDEX IF NOT EXISTS idx_order_hold ON "order"(hold_id);