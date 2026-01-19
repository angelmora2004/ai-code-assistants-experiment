-- Fix: Make hold_id nullable in orders table
-- This allows orders to persist even after the hold is deleted

ALTER TABLE orders
DROP CONSTRAINT "orders_hold_id_fkey";

ALTER TABLE orders
ADD CONSTRAINT "orders_hold_id_fkey" 
FOREIGN KEY (hold_id) REFERENCES holds(id) ON DELETE SET NULL;

-- Update the constraint
ALTER TABLE orders
ALTER COLUMN hold_id DROP NOT NULL;

-- Drop and recreate the index if needed (no changes required)
-- CREATE INDEX idx_orders_hold_id ON orders(hold_id);
