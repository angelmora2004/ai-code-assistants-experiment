const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class OrderService {
  constructor() {
    this.PAYMENT_PROCESSING_TIME = parseInt(process.env.PAYMENT_PROCESSING_TIME_MS || '3000');
    this.PAYMENT_SUCCESS_RATE = parseFloat(process.env.PAYMENT_SUCCESS_RATE || '0.9');
  }
  
  async createOrder(userId, holdId, idempotencyKey) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get hold details
      const holdResult = await client.query(`
        SELECT h.id, h.event_id, h.user_id, h.expires_at,
               json_agg(json_build_object(
                 'seat_id', ss.seat_id,
                 'price', pt.price
               )) as seats
        FROM holds h
        JOIN seat_status ss ON h.id = ss.hold_id
        JOIN seats s ON ss.seat_id = s.id
        JOIN price_tiers pt ON h.event_id = pt.event_id AND s.section = pt.section
        WHERE h.id = $1
        GROUP BY h.id
      `, [holdId]);
      
      if (holdResult.rows.length === 0) {
        throw new Error('Hold not found');
      }
      
      const hold = holdResult.rows[0];
      
      if (hold.user_id !== userId) {
        throw new Error('Unauthorized');
      }
      
      if (new Date(hold.expires_at) < new Date()) {
        throw new Error('Hold expired');
      }
      
      // Check for existing order with same idempotency key
      const existingOrder = await client.query(`
        SELECT id, status, total, created_at
        FROM orders
        WHERE user_id = $1 AND event_id = $2 AND idempotency_key = $3
      `, [userId, hold.event_id, idempotencyKey]);
      
      if (existingOrder.rows.length > 0) {
        await client.query('COMMIT');
        return existingOrder.rows[0];
      }
      
      // Calculate total
      const total = hold.seats.reduce((sum, seat) => sum + parseFloat(seat.price), 0);
      
      // Create order
      const orderId = uuidv4();
      await client.query(`
        INSERT INTO orders (id, user_id, event_id, hold_id, total, status, idempotency_key)
        VALUES ($1, $2, $3, $4, $5, 'PENDING', $6)
      `, [orderId, userId, hold.event_id, holdId, total, idempotencyKey]);
      
      // Create initial payment attempt
      const paymentId = uuidv4();
      await client.query(`
        INSERT INTO payment_attempts (id, order_id, status)
        VALUES ($1, $2, 'INIT')
      `, [paymentId, orderId]);
      
      await client.query('COMMIT');
      
      // Start async payment processing
      this.processPayment(orderId, paymentId);
      
      return {
        id: orderId,
        status: 'PENDING',
        total,
        created_at: new Date().toISOString()
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  
  async processPayment(orderId, paymentId) {
    // Simulate async payment processing
    setTimeout(async () => {
      const client = await pool.connect();
      
      try {
        await client.query('BEGIN');
        
        // Update payment to processing
        await client.query(`
          UPDATE payment_attempts
          SET status = 'PROCESSING'
          WHERE id = $1
        `, [paymentId]);
        
        await client.query('COMMIT');
        
        // Simulate payment delay
        await new Promise(resolve => setTimeout(resolve, this.PAYMENT_PROCESSING_TIME));
        
        // Simulate success/failure
        const success = Math.random() < this.PAYMENT_SUCCESS_RATE;
        
        await client.query('BEGIN');
        
        if (success) {
          // Get order and hold info
          const orderResult = await client.query(`
            SELECT o.id, o.hold_id, o.event_id
            FROM orders o
            WHERE o.id = $1 AND o.status = 'PENDING'
            FOR UPDATE
          `, [orderId]);
          
          if (orderResult.rows.length === 0) {
            throw new Error('Order not found or already processed');
          }
          
          const order = orderResult.rows[0];
          
          // Verify all seats are still held
          const seatsResult = await client.query(`
            SELECT ss.id, ss.status, ss.hold_id, ss.version
            FROM seat_status ss
            WHERE ss.hold_id = $1
            FOR UPDATE
          `, [order.hold_id]);
          
          const invalidSeats = seatsResult.rows.filter(s => 
            s.status !== 'HELD' || s.hold_id !== order.hold_id
          );
          
          if (invalidSeats.length > 0) {
            throw new Error('Seats no longer held');
          }
          
          // Mark seats as sold
          for (const seat of seatsResult.rows) {
            await client.query(`
              UPDATE seat_status
              SET status = 'SOLD', order_id = $1, hold_id = NULL, version = version + 1
              WHERE id = $2 AND version = $3
            `, [orderId, seat.id, seat.version]);
          }
          
          // Update order
          await client.query(`
            UPDATE orders
            SET status = 'PAID', paid_at = NOW()
            WHERE id = $1
          `, [orderId]);
          
          // Update payment attempt
          await client.query(`
            UPDATE payment_attempts
            SET status = 'SUCCESS', completed_at = NOW()
            WHERE id = $1
          `, [paymentId]);
          
          // Delete hold
          await client.query('DELETE FROM holds WHERE id = $1', [order.hold_id]);
          
          // Check if event is sold out
          const availableSeats = await client.query(`
            SELECT COUNT(*)::int as count
            FROM seat_status
            WHERE event_id = $1 AND status = 'AVAILABLE'
          `, [order.event_id]);
          
          if (availableSeats.rows[0].count === 0) {
            await client.query(`
              UPDATE events SET status = 'AGOTADO' WHERE id = $1
            `, [order.event_id]);
          }
          
          await client.query('COMMIT');
          
          console.log(`Payment succeeded for order ${orderId}`);
          
        } else {
          // Payment failed
          await client.query(`
            UPDATE payment_attempts
            SET status = 'FAIL', completed_at = NOW()
            WHERE id = $1
          `, [paymentId]);
          
          await client.query(`
            UPDATE orders
            SET status = 'FAILED'
            WHERE id = $1
          `, [orderId]);
          
          await client.query('COMMIT');
          
          console.log(`Payment failed for order ${orderId}`);
        }
        
      } catch (error) {
        await client.query('ROLLBACK');
        console.error(`Error processing payment for order ${orderId}:`, error);
        
        // Mark payment as failed
        try {
          await client.query(`
            UPDATE payment_attempts
            SET status = 'FAIL', completed_at = NOW()
            WHERE id = $1
          `, [paymentId]);
          
          await client.query(`
            UPDATE orders
            SET status = 'FAILED'
            WHERE id = $1
          `, [orderId]);
        } catch (updateError) {
          console.error('Error updating failed payment:', updateError);
        }
      } finally {
        client.release();
      }
    }, 100);
  }
  
  async getOrderById(orderId, userId) {
    const client = await pool.connect();
    
    try {
      const result = await client.query(`
        SELECT 
          o.id,
          o.user_id,
          o.event_id,
          o.total,
          o.status,
          o.created_at,
          o.paid_at,
          e.name as event_name,
          e.start_at as event_start_at,
          json_agg(json_build_object(
            'id', s.id,
            'section', s.section,
            'row', s.row,
            'number', s.number,
            'price', pt.price
          )) as seats
        FROM orders o
        JOIN events e ON o.event_id = e.id
        LEFT JOIN seat_status ss ON o.id = ss.order_id
        LEFT JOIN seats s ON ss.seat_id = s.id
        LEFT JOIN price_tiers pt ON e.id = pt.event_id AND s.section = pt.section
        WHERE o.id = $1
        GROUP BY o.id, e.name, e.start_at
      `, [orderId]);
      
      if (result.rows.length === 0) {
        return null;
      }
      
      const order = result.rows[0];
      
      // Check authorization
      if (order.user_id !== userId) {
        throw new Error('Unauthorized');
      }
      
      return order;
    } finally {
      client.release();
    }
  }
  
  async getUserOrders(userId) {
    const client = await pool.connect();
    
    try {
      const result = await client.query(`
        SELECT 
          o.id,
          o.event_id,
          o.total,
          o.status,
          o.created_at,
          o.paid_at,
          e.name as event_name,
          e.start_at as event_start_at,
          COUNT(ss.id)::int as seat_count
        FROM orders o
        JOIN events e ON o.event_id = e.id
        LEFT JOIN seat_status ss ON o.id = ss.order_id
        WHERE o.user_id = $1
        GROUP BY o.id, e.name, e.start_at
        ORDER BY o.created_at DESC
      `, [userId]);
      
      return result.rows;
    } finally {
      client.release();
    }
  }
}

module.exports = new OrderService();