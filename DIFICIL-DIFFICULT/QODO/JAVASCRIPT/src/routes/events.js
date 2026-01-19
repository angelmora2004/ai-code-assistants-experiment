import { Router } from "express";
import { pool } from "../services/db.js";
import { bestContiguousSeats } from "../services/bestSeats.js";

const router = Router();

router.get("/", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT e.id, e.name, e.start_at, e.status, e.high_demand, v.name as venue_name
     FROM event e JOIN venue v ON v.id=e.venue_id ORDER BY e.start_at`
  );
  res.json(
    rows.map((r) => ({
      id: r.id,
      name: r.name,
      startAt: new Date(r.start_at).toISOString(),
      status: r.status,
      highDemand: r.high_demand,
      venueName: r.venue_name,
    }))
  );
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;
  const { rows } = await pool.query(
    `SELECT e.*, v.name as venue_name, v.layout
     FROM event e JOIN venue v ON v.id=e.venue_id WHERE e.id=$1`,
    [id]
  );
  const e = rows[0];
  if (!e) return res.status(404).json({ error: "Not found" });
  const tiers = await pool.query(
    "SELECT section, price FROM price_tier WHERE event_id=$1",
    [id]
  );
  res.json({
    id: e.id,
    name: e.name,
    startAt: new Date(e.start_at).toISOString(),
    status: e.status,
    highDemand: e.high_demand,
    venue: { id: e.venue_id, name: e.venue_name, layout: e.layout },
    pricing: tiers.rows,
  });
});

router.get("/:id/seats", async (req, res) => {
  const { id } = req.params;
  const { rows } = await pool.query(
    `SELECT s.id as seat_id, s.section, s.row, s.number, ss.status
     FROM seat s JOIN seat_status ss ON ss.seat_id=s.id AND ss.event_id=$1
     ORDER BY s.section, s.row, s.number`,
    [id]
  );
  res.json(rows);
});

// Optional best seats endpoint
router.get("/:id/best", async (req, res) => {
  const { id } = req.params;
  const count = Math.min(6, Math.max(1, parseInt(req.query.count || '1', 10)));
  const { rows } = await pool.query(
    `SELECT s.id as seat_id, s.section, s.row, s.number, ss.status
     FROM seat s JOIN seat_status ss ON ss.seat_id=s.id AND ss.event_id=$1
     ORDER BY s.section, s.row, s.number`,
    [id]
  );
  const best = bestContiguousSeats(rows, count);
  res.json({ seatIds: best, count });
});

router.get("/:id/stream", async (req, res) => {
  // SSE stream for seat events
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const clientId = Date.now() + ":" + Math.random();
  const eventId = req.params.id;

  // A very simple in-memory pubsub per event
  global.sseClients = global.sseClients || {};
  global.sseClients[eventId] = global.sseClients[eventId] || new Set();
  const set = global.sseClients[eventId];
  set.add(res);

  req.on("close", () => {
    set.delete(res);
  });
});

export function publishEvent(eventId, type, data) {
  const set = global.sseClients?.[eventId];
  if (!set) return;
  const payload = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of set) {
    res.write(payload);
  }
}

export default router;
