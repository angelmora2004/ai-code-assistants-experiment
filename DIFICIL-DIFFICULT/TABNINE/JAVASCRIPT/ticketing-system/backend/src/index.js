const express = require('express');
const router = express.Router();
const { startHoldCleanupJob } = require('./holdCleanup');
const { startQueueProcessorJob } = require('./queueProcessor');
const logger = require('../utils/logger');


const User = require('./User');
const Event = require('./Event');
const Seat = require('./Seat');
const Order = require('./Order');
const Hold = require('./Hold');

const authRoutes = require('./auth.routes');
const eventRoutes = require('./event.routes');
const holdRoutes = require('./hold.routes');
const orderRoutes = require('./order.routes');
const queueRoutes = require('./queue.routes');
const sseRoutes = require('./sse.routes');

router.use('/auth', authRoutes);
router.use('/events', eventRoutes);
router.use('/holds', holdRoutes);
router.use('/orders', orderRoutes);
router.use('/queue', queueRoutes);
router.use('/sse', sseRoutes);

function startAllJobs() {
  logger.info('Starting background jobs...');
  
  startHoldCleanupJob();
  startQueueProcessorJob();
  
  logger.info('All background jobs started');
}

module.exports = router;

module.exports = {
  User,
  Event,
  Seat,
  Order,
  Hold,
  startAllJobs
};