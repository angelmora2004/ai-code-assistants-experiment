const holdService = require('../../services/holdService');
const pool = require('../../config/database');

describe('HoldService', () => {
  let venueId, eventId, seatIds, userId;

  beforeEach(async () => {
    const client = await pool.connect();
    try {
      await client.query('TRUNCATE users, events, venues, seats, seat_status, holds CASCADE');
    } finally {
      client.release();
    }

    userId = await createTestUser();
    const venue = await createTestVenue();
    venueId = venue.venueId;
    seatIds = venue.seatIds;
    eventId = await createTestEvent(venueId);

    // Initialize seat status
    const client2 = await pool.connect();
    try {
      for (const seatId of seatIds) {
        await client2.query(
          'INSERT INTO seat_status (event_id, seat_id, status) VALUES ($1, $2, $3)',
          [eventId, seatId, 'AVAILABLE']
        );
      }
    } finally {
      client2.release();
    }
  });

  describe('createHold', () => {
    it('should create hold for available seats', async () => {
      const seatsToHold = seatIds.slice(0, 2);
      const hold = await holdService.createHold(eventId, userId, seatsToHold);

      expect(hold).toBeDefined();
      expect(hold.id).toBeDefined();
      expect(hold.eventId).toBe(eventId);
      expect(hold.userId).toBe(userId);
      expect(hold.seats).toHaveLength(2);
    });

    it('should throw error for already held seats', async () => {
      const seatsToHold = seatIds.slice(0, 2);
      await holdService.createHold(eventId, userId, seatsToHold);

      const userId2 = await createTestUser();
      await expect(
        holdService.createHold(eventId, userId2, seatsToHold)
      ).rejects.toThrow();
    });

    it('should set correct expiration time', async () => {
      const seatsToHold = seatIds.slice(0, 2);
      const hold = await holdService.createHold(eventId, userId, seatsToHold);

      const expiresAt = new Date(hold.expiresAt);
      const now = new Date();
      const diffMinutes = (expiresAt - now) / (1000 * 60);

      expect(diffMinutes).toBeGreaterThan(9);
      expect(diffMinutes).toBeLessThan(11);
    });

    it('should update seat status to HELD', async () => {
      const seatsToHold = seatIds.slice(0, 2);
      await holdService.createHold(eventId, userId, seatsToHold);

      const client = await pool.connect();
      try {
        const result = await client.query(
          'SELECT status FROM seat_status WHERE event_id = $1 AND seat_id = ANY($2)',
          [eventId, seatsToHold]
        );

        expect(result.rows.every(r => r.status === 'HELD')).toBe(true);
      } finally {
        client.release();
      }
    });
  });

  describe('releaseHold', () => {
    it('should release hold and free seats', async () => {
      const seatsToHold = seatIds.slice(0, 2);
      const hold = await holdService.createHold(eventId, userId, seatsToHold);

      await holdService.releaseHold(hold.id, userId);

      const client = await pool.connect();
      try {
        const result = await client.query(
          'SELECT status FROM seat_status WHERE event_id = $1 AND seat_id = ANY($2)',
          [eventId, seatsToHold]
        );

        expect(result.rows.every(r => r.status === 'AVAILABLE')).toBe(true);
      } finally {
        client.release();
      }
    });

    it('should throw error for unauthorized release', async () => {
      const seatsToHold = seatIds.slice(0, 2);
      const hold = await holdService.createHold(eventId, userId, seatsToHold);

      const userId2 = await createTestUser();
      await expect(
        holdService.releaseHold(hold.id, userId2)
      ).rejects.toThrow('Unauthorized');
    });
  });

  describe('releaseExpiredHolds', () => {
    it('should release expired holds', async () => {
      const seatsToHold = seatIds.slice(0, 2);
      const hold = await holdService.createHold(eventId, userId, seatsToHold);

      // Manually expire the hold
      const client = await pool.connect();
      try {
        await client.query(
          'UPDATE holds SET expires_at = $1 WHERE id = $2',
          [new Date(Date.now() - 1000), hold.id]
        );
      } finally {
        client.release();
      }

      const released = await holdService.releaseExpiredHolds();

      expect(released.length).toBeGreaterThan(0);
      expect(released[0].eventId).toBe(eventId);
    });

    it('should not release non-expired holds', async () => {
      const seatsToHold = seatIds.slice(0, 2);
      await holdService.createHold(eventId, userId, seatsToHold);

      const released = await holdService.releaseExpiredHolds();

      expect(released.length).toBe(0);
    });
  });
});