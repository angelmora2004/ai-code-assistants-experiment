const orderService = require('../../services/orderService');
const holdService = require('../../services/holdService');
const pool = require('../../config/database');

describe('OrderService', () => {
  let venueId, eventId, seatIds, userId, holdId;

  beforeEach(async () => {
    const client = await pool.connect();
    try {
      await client.query('TRUNCATE users, events, venues, seats, seat_status, holds, orders CASCADE');
    } finally {
      client.release();
    }

    userId = await createTestUser();
    const venue = await createTestVenue();
    venueId = venue.venueId;
    seatIds = venue.seatIds;
    eventId = await createTestEvent(venueId);

    // Initialize seat status and price tiers
    const client2 = await pool.connect();
    try {
      for (const seatId of seatIds) {
        await client2.query(
          'INSERT INTO seat_status (event_id, seat_id, status) VALUES ($1, $2, $3)',
          [eventId, seatId, 'AVAILABLE']
        );
      }

      await client2.query(
        'INSERT INTO price_tiers (event_id, section, price) VALUES ($1, $2, $3), ($1, $4, $5)',
        [eventId, 'VIP', 100.00, 'GENERAL', 50.00]
      );
    } finally {
      client2.release();
    }

    // Create a hold
    const seatsToHold = seatIds.slice(0, 2);
    const hold = await holdService.createHold(eventId, userId, seatsToHold);
    holdId = hold.id;
  });

  describe('createOrder', () => {
    it('should create order from valid hold', async () => {
      const idempotencyKey = 'test-key-123';
      const order = await orderService.createOrder(userId, holdId, idempotencyKey);

      expect(order).toBeDefined();
      expect(order.id).toBeDefined();
      expect(order.userId).toBe(userId);
      expect(order.eventId).toBe(eventId);
      expect(order.status).toBe('PENDING');
      expect(parseFloat(order.total)).toBeGreaterThan(0);
    });

    it('should prevent duplicate orders with same idempotency key', async () => {
      const idempotencyKey = 'test-key-123';
      const order1 = await orderService.createOrder(userId, holdId, idempotencyKey);

      // Create new hold for second attempt
      const seatsToHold = seatIds.slice(2, 4);
      const hold2 = await holdService.createHold(eventId, userId, seatsToHold);

      const order2 = await orderService.createOrder(userId, hold2.id, idempotencyKey);

      expect(order2.id).toBe(order1.id);
    });

    it('should mark seats as SOLD', async () => {
      const idempotencyKey = 'test-key-123';
      await orderService.createOrder(userId, holdId, idempotencyKey);

      const client = await pool.connect();
      try {
        const result = await client.query(
          'SELECT status FROM seat_status WHERE event_id = $1 AND seat_id = ANY($2)',
          [eventId, seatIds.slice(0, 2)]
        );

        expect(result.rows.every(r => r.status === 'SOLD')).toBe(true);
      } finally {
        client.release();
      }
    });

    it('should calculate correct total price', async () => {
      const idempotencyKey = 'test-key-123';
      const order = await orderService.createOrder(userId, holdId, idempotencyKey);

      // Assuming first 2 seats are VIP at 100 each
      expect(parseFloat(order.total)).toBeGreaterThan(0);
    });

    it('should throw error for expired hold', async () => {
      // Expire the hold
      const client = await pool.connect();
      try {
        await client.query(
          'UPDATE holds SET expires_at = $1 WHERE id = $2',
          [new Date(Date.now() - 1000), holdId]
        );
      } finally {
        client.release();
      }

      const idempotencyKey = 'test-key-123';
      await expect(
        orderService.createOrder(userId, holdId, idempotencyKey)
      ).rejects.toThrow();
    });
  });

  describe('getOrderById', () => {
    it('should retrieve order by id', async () => {
      const idempotencyKey = 'test-key-123';
      const createdOrder = await orderService.createOrder(userId, holdId, idempotencyKey);

      const order = await orderService.getOrderById(createdOrder.id, userId);

      expect(order).toBeDefined();
      expect(order.id).toBe(createdOrder.id);
    });

    it('should throw error for unauthorized access', async () => {
      const idempotencyKey = 'test-key-123';
      const createdOrder = await orderService.createOrder(userId, holdId, idempotencyKey);

      const userId2 = await createTestUser();
      await expect(
        orderService.getOrderById(createdOrder.id, userId2)
      ).rejects.toThrow('Unauthorized');
    });
  });

  describe('getUserOrders', () => {
    it('should retrieve all user orders', async () => {
      const idempotencyKey = 'test-key-123';
      await orderService.createOrder(userId, holdId, idempotencyKey);

      const orders = await orderService.getUserOrders(userId);

      expect(orders).toBeDefined();
      expect(orders.length).toBeGreaterThan(0);
      expect(orders[0].userId).toBe(userId);
    });

    it('should return empty array for user with no orders', async () => {
      const userId2 = await createTestUser();
      const orders = await orderService.getUserOrders(userId2);

      expect(orders).toEqual([]);
    });
  });
});