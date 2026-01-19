const cron = require('node-cron');
const queueService = require('../services/queueService');
const eventService = require('../services/eventService');
const logger = require('../utils/logger');
const { QUEUE_BATCH_SIZE } = require('../config/constants');

// Run every 30 seconds
const schedule = '*/30 * * * * *';

function startQueueProcessorJob() {
  cron.schedule(schedule, async () => {
    try {
      logger.info('Running queue processor job...');
      
      // Get all high-demand events that are on sale
      const events = await eventService.getHighDemandEvents();
      
      for (const event of events) {
        try {
          // Process queue for each event
          const activated = await queueService.processQueue(event.id, QUEUE_BATCH_SIZE);
          
          if (activated.length > 0) {
            logger.info(`Activated ${activated.length} users for event ${event.id}`);
          }
          
          // Expire old active entries
          await queueService.expireQueueEntries();
        } catch (error) {
          logger.error(`Error processing queue for event ${event.id}:`, error);
        }
      }
    } catch (error) {
      logger.error('Error in queue processor job:', error);
    }
  });

  logger.info('Queue processor job scheduled');
}

module.exports = { startQueueProcessorJob };