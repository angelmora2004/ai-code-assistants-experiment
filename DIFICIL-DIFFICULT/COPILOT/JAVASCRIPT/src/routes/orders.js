import express from "express";
import * as orderService from "../services/orderService.js";
import { authenticate } from "../middleware/auth.js";
import { startOrderPolling } from "../services/sseService.js";

const router = express.Router();

// Create order
router.post("/", authenticate, async (req, res, next) => {
  try {
    const { holdId } = req.body;
    const idempotencyKey = req.headers["x-idempotency-key"];

    const order = await orderService.createOrder(
      req.user.id,
      holdId,
      idempotencyKey
    );

    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
});

// Get order details
router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const order = await orderService.getOrder(req.params.id, req.user.id);
    res.json(order);
  } catch (error) {
    next(error);
  }
});

// Get user orders
router.get("/user/me", authenticate, async (req, res, next) => {
  try {
    const orders = await orderService.getUserOrders(req.user.id);
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// SSE stream for order updates
router.get("/:id/stream", authenticate, (req, res, next) => {
  const orderId = req.params.id;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  // Send initial connection message
  res.write(`data: ${JSON.stringify({ type: "connected", orderId })}\n\n`);

  // Start polling for order status
  startOrderPolling(orderId, res);

  // Send initial status
  (async () => {
    try {
      const order = await orderService.getOrder(orderId, req.user.id);
      res.write(`event: InitialState\ndata: ${JSON.stringify({ order })}\n\n`);
    } catch (error) {
      console.error("Error sending initial order state:", error);
    }
  })();
});

export default router;
