const cron = require('node-cron');
const holdService = require('../services/holdService');
const logger = require('../utils/logger');

// Run every minute
const schedule = '* * * * *';

function startHoldCleanupJob() {
  cron.schedule(schedule, async () => {
    try {
      logger.info('Running hold cleanup job...');
      const released = await holdService.releaseExpiredHolds();
      
      if (released.length > 0) {
        logger.info(`Released ${released.length} expired holds`);
      }
    } catch (error) {
      logger.error('Error in hold cleanup job:', error);
    }
  });

  logger.info('Hold cleanup job scheduled');
}

module.exports = { startHoldCleanupJob };