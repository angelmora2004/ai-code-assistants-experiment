const express = require("express");
const router = express.Router();
const eventController = require("../controllers/eventController");
const { authenticate, requireRole } = require("../middleware/auth");

router.get("/", eventController.getEvents);
router.get("/:eventId", eventController.getEventById);
router.get("/:eventId/seats", eventController.getEventSeats);
router.post(
  "/",
  authenticate,
  requireRole("ADMIN"),
  eventController.createEvent
);
router.put(
  "/:eventId",
  authenticate,
  requireRole("ADMIN"),
  eventController.updateEvent
);
router.delete(
  "/:eventId",
  authenticate,
  requireRole("ADMIN"),
  eventController.deleteEvent
);

module.exports = router;
