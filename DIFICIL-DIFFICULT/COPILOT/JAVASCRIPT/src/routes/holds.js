import express from "express";
import * as holdService from "../services/holdService.js";
import { authenticate } from "../middleware/auth.js";
import { broadcastToEvent } from "../services/sseService.js";

const router = express.Router();

// Get hold details
router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const hold = await holdService.getHold(req.params.id, req.user.id);
    res.json(hold);
  } catch (error) {
    next(error);
  }
});

// Release hold
router.delete("/:id", authenticate, async (req, res, next) => {
  try {
    const result = await holdService.releaseHold(req.params.id, req.user.id);

    // Get event ID to broadcast
    const hold = await holdService
      .getHold(req.params.id, req.user.id)
      .catch(() => null);
    if (hold) {
      // Broadcast seat released events
      for (const seatId of hold.seat_ids) {
        broadcastToEvent(hold.event_id, "SeatReleased", { seatId });
      }
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
