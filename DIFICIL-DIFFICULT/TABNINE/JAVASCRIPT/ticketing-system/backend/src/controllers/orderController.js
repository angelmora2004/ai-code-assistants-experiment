const orderService = require('../services/orderService');
const { v4: uuidv4 } = require('uuid');

class OrderController {
  async createOrder(req, res, next) {
    try {
      const { holdId } = req.body;
      const userId = req.user.userId;
      
      if (!holdId) {
        return res.status(400).json({ error: 'Hold ID required' });
      }
      
      // Generate idempotency key from request or use provided one
      const idempotencyKey = req.headers['idempotency-key'] || uuidv4();
      
      const order = await orderService.createOrder(userId, holdId, idempotencyKey);
      
      res.status(201).json({
        message: 'Order created successfully',
        order
      });
    } catch (error) {
      next(error);
    }
  }
  
  async getOrder(req, res, next) {
    try {
      const { orderId } = req.params;
      const userId = req.user.userId;
      
      const order = await orderService.getOrderById(orderId, userId);
      
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      res.json({ order });
    } catch (error) {
      if (error.message === 'Unauthorized') {
        return res.status(403).json({ error: error.message });
      }
      next(error);
    }
  }
  
  async getUserOrders(req, res, next) {
    try {
      const userId = req.user.userId;
      const orders = await orderService.getUserOrders(userId);
      
      res.json({ orders });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new OrderController();