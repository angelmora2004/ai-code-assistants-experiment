import express from "express";
import * as queueService from "../services/queueService.js";
import { authenticate } from "../middleware/auth.js";
import { startQueuePolling } from "../services/sseService.js";

const router = express.Router();

// Enter queue for event
router.post("/events/:eventId/enter", authenticate, async (req, res, next) => {
  try {
    const result = await queueService.enterQueue(
      req.params.eventId,
      req.user.id
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

// Get queue status
router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const status = await queueService.getQueueStatus(
      req.params.id,
      req.user.id
    );
    res.json(status);
  } catch (error) {
    next(error);
  }
});

// SSE stream for queue updates
router.get("/:id/stream", authenticate, (req, res) => {
  const queueId = req.params.id;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  // Send initial connection message
  res.write(`data: ${JSON.stringify({ type: "connected", queueId })}\n\n`);

  // Start polling for queue updates
  startQueuePolling(queueId, res);

  // Send initial status
  (async () => {
    try {
      const status = await queueService.getQueueStatus(queueId, req.user.id);
      res.write(`event: InitialState\ndata: ${JSON.stringify(status)}\n\n`);
    } catch (error) {
      console.error("Error sending initial queue state:", error);
    }
  })();
});

export default router;
