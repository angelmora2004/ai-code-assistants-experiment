const holdService = require('../services/holdService');
const sseService = require('../services/sseService');

class HoldController {
  async createHold(req, res, next) {
    try {
      const { eventId, seatIds, queueToken } = req.body;
      const userId = req.user.userId;
      
      if (!eventId || !seatIds || !Array.isArray(seatIds)) {
        return res.status(400).json({ error: 'Invalid request data' });
      }
      
      const hold = await holdService.createHold(eventId, userId, seatIds, queueToken);
      
      // Notify other clients
      sseService.sendSeatHeld(eventId, seatIds);
      
      res.status(201).json({
        message: 'Seats held successfully',
        hold
      });
    } catch (error) {
      if (error.statusCode === 409) {
        return res.status(409).json({
          error: error.message,
          conflictingSeats: error.conflictingSeats
        });
      }
      next(error);
    }
  }
  
  async releaseHold(req, res, next) {
    try {
      const { holdId } = req.params;
      const userId = req.user.userId;
      
      const result = await holdService.releaseHold(holdId, userId);
      
      // Get released seats
      const hold = await holdService.getHoldById(holdId);
      if (hold) {
        const seatIds = hold.seats.map(s => s.id);
        sseService.sendSeatReleased(result.eventId, seatIds);
      }
      
      res.json({ message: 'Hold released successfully' });
    } catch (error) {
      if (error.message === 'Unauthorized') {
        return res.status(403).json({ error: error.message });
      }
      next(error);
    }
  }
  
  async getHold(req, res, next) {
    try {
      const { holdId } = req.params;
      const hold = await holdService.getHoldById(holdId);
      
      if (!hold) {
        return res.status(404).json({ error: 'Hold not found' });
      }
      
      if (hold.user_id !== req.user.userId) {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      res.json({ hold });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new HoldController();