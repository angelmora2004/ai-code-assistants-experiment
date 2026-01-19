import express from "express";
import * as eventService from "../services/eventService.js";
import * as holdService from "../services/holdService.js";
import { authenticate, optionalAuth } from "../middleware/auth.js";
import {
  addEventClient,
  broadcastToEvent,
  startOrderPolling,
} from "../services/sseService.js";
import pool from "../db/pool.js";

const router = express.Router();

// Get all events
router.get("/", async (req, res, next) => {
  try {
    const events = await eventService.getEvents();
    res.json(events);
  } catch (error) {
    next(error);
  }
});

// Get event details
router.get("/:id", async (req, res, next) => {
  try {
    const event = await eventService.getEvent(req.params.id);
    res.json(event);
  } catch (error) {
    next(error);
  }
});

// Get event seats
router.get("/:id/seats", async (req, res, next) => {
  try {
    const seats = await eventService.getEventSeats(req.params.id);
    res.json(seats);
  } catch (error) {
    next(error);
  }
});

// SSE stream for event updates
router.get("/:id/stream", optionalAuth, (req, res) => {
  const eventId = req.params.id;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  // Send initial connection message
  res.write(`data: ${JSON.stringify({ type: "connected", eventId })}\n\n`);

  // Add client to event subscribers
  addEventClient(eventId, res);

  // Send current seat status
  (async () => {
    try {
      const seats = await eventService.getEventSeats(eventId);
      res.write(`event: InitialState\ndata: ${JSON.stringify({ seats })}\n\n`);
    } catch (error) {
      console.error("Error sending initial state:", error);
    }
  })();

  // Poll for seat changes
  let lastSeats = null;
  const pollInterval = setInterval(async () => {
    try {
      const client = await pool.connect();
      try {
        const result = await client.query(
          `SELECT seat_id, status, updated_at 
           FROM seat_statuses 
           WHERE event_id = $1 
           ORDER BY updated_at DESC 
           LIMIT 100`,
          [eventId]
        );

        const currentSeats = JSON.stringify(result.rows);
        if (currentSeats !== lastSeats) {
          lastSeats = currentSeats;

          // Check for specific changes
          for (const row of result.rows) {
            if (row.status === "HELD") {
              broadcastToEvent(eventId, "SeatHeld", { seatId: row.seat_id });
            } else if (row.status === "SOLD") {
              broadcastToEvent(eventId, "SeatSold", { seatId: row.seat_id });
            } else if (row.status === "AVAILABLE") {
              broadcastToEvent(eventId, "SeatReleased", {
                seatId: row.seat_id,
              });
            }
          }
        }

        // Check if sold out
        const statusResult = await client.query(
          "SELECT status FROM events WHERE id = $1",
          [eventId]
        );

        if (
          statusResult.rows.length > 0 &&
          statusResult.rows[0].status === "AGOTADO"
        ) {
          broadcastToEvent(eventId, "EventSoldOut", { eventId });
        }
      } finally {
        client.release();
      }
    } catch (error) {
      console.error("Error polling seats:", error);
    }
  }, 2000);

  req.on("close", () => {
    clearInterval(pollInterval);
  });
});

// Create hold
router.post("/:id/holds", authenticate, async (req, res, next) => {
  try {
    const { seatIds, queueToken } = req.body;
    const result = await holdService.createHold(
      req.params.id,
      req.user.id,
      seatIds,
      queueToken
    );

    // Broadcast seat held events
    for (const seat of result.seats) {
      broadcastToEvent(req.params.id, "SeatHeld", { seatId: seat.id });
    }

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
