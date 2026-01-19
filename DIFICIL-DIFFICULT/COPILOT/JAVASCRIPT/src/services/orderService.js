import pool from '../db/pool.js';
import { ValidationError, NotFoundError, ConflictError, UnprocessableError } from '../middleware/errors.js';
import { v4 as uuidv4 } from 'uuid';

const PAYMENT_TIMEOUT_SECONDS = parseInt(process.env.PAYMENT_TIMEOUT_SECONDS) || 120;

export const createOrder = async (userId, holdId, idempotencyKey) => {
  if (!holdId) {
    throw new ValidationError('Hold ID is required');
  }

  if (!idempotencyKey) {
    throw new ValidationError('Idempotency key is required');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get hold details
    const holdResult = await client.query(
      `SELECT h.id, h.event_id, h.user_id, h.seat_ids, h.expires_at,
              e.name as event_name
       FROM holds h
       JOIN events e ON h.event_id = e.id
       WHERE h.id = $1`,
      [holdId]
    );

    if (holdResult.rows.length === 0) {
      throw new NotFoundError('Hold not found');
    }

    const hold = holdResult.rows[0];

    // Check ownership
    if (hold.user_id !== userId) {
      throw new ValidationError('Hold does not belong to user');
    }

    // Check if hold expired
    if (new Date(hold.expires_at) < new Date()) {
      throw new UnprocessableError('Hold has expired');
    }

    // Check for existing order with same idempotency key
    const existingOrderResult = await client.query(
      `SELECT id, status, total, created_at, paid_at
       FROM orders
       WHERE user_id = $1 AND event_id = $2 AND idempotency_key = $3`,
      [userId, hold.event_id, idempotencyKey]
    );

    if (existingOrderResult.rows.length > 0) {
      // Return existing order (idempotency)
      await client.query('COMMIT');
      return existingOrderResult.rows[0];
    }

    // Calculate total
    const priceResult = await client.query(
      `SELECT SUM(pt.price) as total
       FROM seats s
       JOIN price_tiers pt ON pt.event_id = $1 AND pt.section = s.section
       WHERE s.id = ANY($2)`,
      [hold.event_id, hold.seat_ids]
    );

    const total = parseFloat(priceResult.rows[0].total) || 0;

    // Create order
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, event_id, hold_id, total, status, idempotency_key)
       VALUES ($1, $2, $3, $4, 'PENDING', $5)
       RETURNING id, user_id, event_id, hold_id, total, status, idempotency_key, created_at, paid_at`,
      [userId, hold.event_id, holdId, total, idempotencyKey]
    );

    const order = orderResult.rows[0];

    // Create initial payment attempt
    await client.query(
      `INSERT INTO payment_attempts (order_id, status)
       VALUES ($1, 'INIT')`,
      [order.id]
    );

    await client.query('COMMIT');

    // Start async payment processing (don't await)
    processPaymentAsync(order.id).catch(err => {
      console.error(`Payment processing error for order ${order.id}:`, err);
    });

    return order;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Simulated async payment processing
const processPaymentAsync = async (orderId) => {
  // Wait a bit to simulate processing
  await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get order and hold
    const orderResult = await client.query(
      `SELECT o.id, o.hold_id, o.status, o.created_at,
              h.event_id, h.seat_ids
       FROM orders o
       JOIN holds h ON o.hold_id = h.id
       WHERE o.id = $1`,
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      throw new NotFoundError('Order not found');
    }

    const order = orderResult.rows[0];

    // Check if order already processed
    if (order.status !== 'PENDING') {
      await client.query('COMMIT');
      return;
    }

    // Check timeout
    const elapsedSeconds = (Date.now() - new Date(order.created_at).getTime()) / 1000;
    if (elapsedSeconds > PAYMENT_TIMEOUT_SECONDS) {
      // Timeout - fail payment
      await client.query(
        `UPDATE payment_attempts SET status = 'FAIL'
         WHERE order_id = $1 AND status = 'INIT'`,
        [orderId]
      );

      await client.query(
        `UPDATE orders SET status = 'FAILED'
         WHERE id = $1`,
        [orderId]
      );

      // Release seats
      await client.query(
        `UPDATE seat_statuses
         SET status = 'AVAILABLE', hold_id = NULL, version = version + 1, updated_at = NOW()
         WHERE hold_id = $1 AND status = 'HELD'`,
        [order.hold_id]
      );

      await client.query('COMMIT');
      return;
    }

    // Update payment attempt to processing
    await client.query(
      `UPDATE payment_attempts SET status = 'PROCESSING'
       WHERE order_id = $1 AND status = 'INIT'`,
      [orderId]
    );

    // Simulate payment (90% success rate)
    const success = Math.random() > 0.1;

    if (success) {
      // Verify seats are still held
      const seatsCheck = await client.query(
        `SELECT seat_id, status, hold_id
         FROM seat_statuses
         WHERE event_id = $1 AND seat_id = ANY($2)
         FOR UPDATE`,
        [order.event_id, order.seat_ids]
      );

      const notHeldByThisHold = seatsCheck.rows.filter(
        s => s.status !== 'HELD' || s.hold_id !== order.hold_id
      );

      if (notHeldByThisHold.length > 0) {
        throw new ConflictError('Seats no longer held');
      }

      // Mark seats as sold
      await client.query(
        `UPDATE seat_statuses
         SET status = 'SOLD', order_id = $1, hold_id = NULL, version = version + 1, updated_at = NOW()
         WHERE hold_id = $2 AND status = 'HELD'`,
        [orderId, order.hold_id]
      );

      // Update order
      await client.query(
        `UPDATE orders SET status = 'PAID', paid_at = NOW()
         WHERE id = $1`,
        [orderId]
      );

      // Update payment attempt
      const providerRef = uuidv4();
      await client.query(
        `UPDATE payment_attempts SET status = 'SUCCESS', provider_ref = $1
         WHERE order_id = $2 AND status = 'PROCESSING'`,
        [providerRef, orderId]
      );

      // Check if event is sold out
      const availableResult = await client.query(
        `SELECT COUNT(*) as available
         FROM seat_statuses
         WHERE event_id = $1 AND status = 'AVAILABLE'`,
        [order.event_id]
      );

      if (parseInt(availableResult.rows[0].available) === 0) {
        await client.query(
          `UPDATE events SET status = 'AGOTADO'
           WHERE id = $1`,
          [order.event_id]
        );
      }

    } else {
      // Payment failed
      await client.query(
        `UPDATE payment_attempts SET status = 'FAIL'
         WHERE order_id = $1 AND status = 'PROCESSING'`,
        [orderId]
      );

      await client.query(
        `UPDATE orders SET status = 'FAILED'
         WHERE id = $1`,
        [orderId]
      );

      // Release seats
      await client.query(
        `UPDATE seat_statuses
         SET status = 'AVAILABLE', hold_id = NULL, version = version + 1, updated_at = NOW()
         WHERE hold_id = $1 AND status = 'HELD'`,
        [order.hold_id]
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Payment processing failed:', error);

    // Mark as failed
    const failClient = await pool.connect();
    try {
      await failClient.query(
        `UPDATE orders SET status = 'FAILED' WHERE id = $1`,
        [orderId]
      );
    } finally {
      failClient.release();
    }
  } finally {
    client.release();
  }
};

export const getOrder = async (orderId, userId) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT o.id, o.user_id, o.event_id, o.hold_id, o.total, o.status, 
              o.idempotency_key, o.created_at, o.paid_at,
              e.name as event_name,
              h.seat_ids
       FROM orders o
       JOIN events e ON o.event_id = e.id
       LEFT JOIN holds h ON o.hold_id = h.id
       WHERE o.id = $1 AND o.user_id = $2`,
      [orderId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Order not found');
    }

    const order = result.rows[0];

    // Get payment attempts
    const paymentsResult = await client.query(
      `SELECT id, status, provider_ref, created_at
       FROM payment_attempts
       WHERE order_id = $1
       ORDER BY created_at DESC`,
      [orderId]
    );

    order.payments = paymentsResult.rows;

    // Get seat details if available
    if (order.seat_ids) {
      const seatsResult = await client.query(
        `SELECT s.id, s.section, s.row_number, s.seat_number, pt.price
         FROM seats s
         JOIN price_tiers pt ON pt.event_id = $1 AND pt.section = s.section
         WHERE s.id = ANY($2)`,
        [order.event_id, order.seat_ids]
      );

      order.seats = seatsResult.rows;
    }

    return order;
  } finally {
    client.release();
  }
};

export const getUserOrders = async (userId) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT o.id, o.event_id, o.total, o.status, o.created_at, o.paid_at,
              e.name as event_name, e.start_at,
              COUNT(ss.seat_id) as seat_count
       FROM orders o
       JOIN events e ON o.event_id = e.id
       LEFT JOIN seat_statuses ss ON o.id = ss.order_id
       WHERE o.user_id = $1
       GROUP BY o.id, e.id
       ORDER BY o.created_at DESC`,
      [userId]
    );

    return result.rows;
  } finally {
    client.release();
  }
};
