-- Check if order exists in database
SELECT 'Orders in database:' as info;
SELECT id, user_id, event_id, hold_id, total, status, created_at FROM orders ORDER BY created_at DESC LIMIT 10;

SELECT '' as separator;
SELECT 'Orders for user 3 (jane@example.com):' as info;
SELECT id, user_id, event_id, hold_id, total, status, created_at FROM orders WHERE user_id = 3;

SELECT '' as separator;
SELECT 'All users:' as info;
SELECT id, email, name FROM users;

SELECT '' as separator;
SELECT 'Tickets with SOLD status:' as info;
SELECT id, seat_id, event_id, status, "order_id", hold_id FROM tickets WHERE status = 'SOLD' LIMIT 10;
