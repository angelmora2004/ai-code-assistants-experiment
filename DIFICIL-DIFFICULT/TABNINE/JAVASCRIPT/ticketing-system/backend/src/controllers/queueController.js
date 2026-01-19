const queueService = require('../services/queueService');

class QueueController {
  async enterQueue(req, res, next) {
    try {
      const { eventId } = req.body;
      const userId = req.user.userId;
      
      if (!eventId) {
        return res.status(400).json({ error: 'Event ID required' });
      }
      
      const result = await queueService.enterQueue(eventId, userId);
      
      res.status(201).json({
        message: 'Entered queue successfully',
        queue: result
      });
    } catch (error) {
      next(error);
    }
  }
  
  async getQueueStatus(req, res, next) {
    try {
      const { queueId } = req.params;
      const userId = req.user.userId;
      
      const status = await queueService.getQueueStatus(queueId, userId);
      
      if (!status) {
        return res.status(404).json({ error: 'Queue entry not found' });
      }
      
      res.json({ queue: status });
    } catch (error) {
      if (error.message === 'Unauthorized') {
        return res.status(403).json({ error: error.message });
      }
      next(error);
    }
  }
}

module.exports = new QueueController();