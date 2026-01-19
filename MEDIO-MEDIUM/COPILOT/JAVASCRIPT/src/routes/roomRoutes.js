const express = require("express");
const RoomController = require("../controllers/roomController");
const ReservationController = require("../controllers/reservationController");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// Public routes
router.get("/", RoomController.list);
router.get("/:id", RoomController.getById);
router.get("/:id/availability", ReservationController.availability);

// Admin only routes
router.post("/", requireAdmin, RoomController.create);
router.patch("/:id", requireAdmin, RoomController.update);
router.delete("/:id", requireAdmin, RoomController.delete);

module.exports = router;
