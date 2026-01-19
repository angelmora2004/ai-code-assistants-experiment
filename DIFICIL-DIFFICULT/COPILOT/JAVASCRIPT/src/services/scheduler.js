import { cleanupExpiredHolds } from './holdService.js';
import { cleanupExpiredQueue, admitFromQueue } from './queueService.js';
import pool from '../db/pool.js';

class Scheduler {
  constructor() {
    this.intervals = [];
  }

  start() {
    console.log('Starting scheduler...');

    // Cleanup expired holds every 30 seconds
    const holdCleanup = setInterval(async () => {
      try {
        const result = await cleanupExpiredHolds();
        if (result.cleaned > 0) {
          console.log(`[Scheduler] Cleaned ${result.cleaned} expired holds, released ${result.seats.length} seats`);
        }
      } catch (error) {
        console.error('[Scheduler] Error cleaning holds:', error);
      }
    }, 30000);

    this.intervals.push(holdCleanup);

    // Cleanup expired queue entries every 5 minutes
    const queueCleanup = setInterval(async () => {
      try {
        const result = await cleanupExpiredQueue();
        if (result.cleaned > 0) {
          console.log(`[Scheduler] Cleaned ${result.cleaned} expired queue entries`);
        }
      } catch (error) {
        console.error('[Scheduler] Error cleaning queue:', error);
      }
    }, 300000);

    this.intervals.push(queueCleanup);

    // Admit users from queue every second
    const queueAdmission = setInterval(async () => {
      try {
        // Get all high demand events
        const client = await pool.connect();
        try {
          const eventsResult = await client.query(
            `SELECT id FROM events WHERE high_demand = true AND status = 'EN_VENTA'`
          );

          for (const event of eventsResult.rows) {
            const result = await admitFromQueue(event.id);
            if (result.admitted > 0) {
              console.log(`[Scheduler] Admitted ${result.admitted} users to event ${event.id}`);
            }
          }
        } finally {
          client.release();
        }
      } catch (error) {
        console.error('[Scheduler] Error admitting from queue:', error);
      }
    }, 1000);

    this.intervals.push(queueAdmission);

    console.log('Scheduler started successfully');
  }

  stop() {
    console.log('Stopping scheduler...');
    this.intervals.forEach(interval => clearInterval(interval));
    this.intervals = [];
    console.log('Scheduler stopped');
  }
}

export default new Scheduler();
