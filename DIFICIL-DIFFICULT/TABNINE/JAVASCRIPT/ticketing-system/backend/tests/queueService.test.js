const queueService = require('../../services/queueService');
const pool = require('../../config/database');

describe('QueueService', () => {
  let venueId, eventId, userId;

  beforeEach(async () => {
    const client = await pool.connect();
    try {
      await client.query('TRUNCATE users, events, venues, queue_entries CASCADE');
    } finally {
      client.release();
    }

    userId = await createTestUser();
    const venue = await createTestVenue();
    venueId = venue.venueId;
    eventId = await createTestEvent(venueId, true); // high demand event
  });

  describe('enterQueue', () => {
    it('should add user to queue', async () => {
      const queue = await queueService.enterQueue(eventId, userId);

      expect(queue).toBeDefined();
      expect(queue.id).toBeDefined();
      expect(queue.eventId).toBe(eventId);
      expect(queue.userId).toBe(userId);
      expect(queue.status).toBe('WAITING');
    });

    it('should assign position in queue', async () => {
      const queue1 = await queueService.enterQueue(eventId, userId);
      
      const userId2 = await createTestUser();
      const queue2 = await queueService.enterQueue(eventId, userId2);

      expect(queue1.position).toBe(1);
      expect(queue2.position).toBe(2);
    });

    it('should prevent duplicate queue entries', async () => {
      await queueService.enterQueue(eventId, userId);

      await expect(
        queueService.enterQueue(eventId, userId)
      ).rejects.toThrow('Already in queue');
    });

    it('should throw error for non-high-demand events', async () => {
      const normalEventId = await createTestEvent(venueId, false);

      await expect(
        queueService.enterQueue(normalEventId, userId)
      ).rejects.toThrow('Event does not require queue');
    });
  });

  describe('getQueueStatus', () => {
    it('should retrieve queue status', async () => {
      const queue = await queueService.enterQueue(eventId, userId);

      const status = await queueService.getQueueStatus(queue.id, userId);

      expect(status).toBeDefined();
      expect(status.id).toBe(queue.id);
      expect(status.position).toBeDefined();
    });

    it('should throw error for unauthorized access', async () => {
      const queue = await queueService.enterQueue(eventId, userId);

      const userId2 = await createTestUser();
      await expect(
        queueService.getQueueStatus(queue.id, userId2)
      ).rejects.toThrow('Unauthorized');
    });
  });

  describe('processQueue', () => {
    it('should activate waiting users', async () => {
      const queue1 = await queueService.enterQueue(eventId, userId);
      
      const userId2 = await createTestUser();
      await queueService.enterQueue(eventId, userId2);

      const activated = await queueService.processQueue(eventId, 1);

      expect(activated.length).toBe(1);
      expect(activated[0].id).toBe(queue1.id);
      expect(activated[0].status).toBe('ACTIVE');
    });

    it('should generate access token for activated users', async () => {
      await queueService.enterQueue(eventId, userId);

      const activated = await queueService.processQueue(eventId, 1);

      expect(activated[0].token).toBeDefined();
      expect(activated[0].token.length).toBeGreaterThan(0);
    });

    it('should respect batch size', async () => {
      await queueService.enterQueue(eventId, userId);
      
      const userId2 = await createTestUser();
      await queueService.enterQueue(eventId, userId2);
      
      const userId3 = await createTestUser();
      await queueService.enterQueue(eventId, userId3);

      const activated = await queueService.processQueue(eventId, 2);

      expect(activated.length).toBe(2);
    });
  });

  describe('expireQueueEntries', () => {
    it('should expire old active entries', async () => {
      const queue = await queueService.enterQueue(eventId, userId);

      // Activate the entry
      await queueService.processQueue(eventId, 1);

      // Manually expire it
      const client = await pool.connect();
      try {
        await client.query(
          'UPDATE queue_entries SET activated_at = $1 WHERE id = $2',
          [new Date(Date.now() - 11 * 60 * 1000), queue.id]
        );
      } finally {
        client.release();
      }

      const expired = await queueService.expireQueueEntries();

      expect(expired.length).toBeGreaterThan(0);
    });
  });
});