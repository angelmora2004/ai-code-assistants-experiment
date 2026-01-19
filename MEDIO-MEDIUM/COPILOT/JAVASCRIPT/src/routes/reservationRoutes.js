const express = require("express");
const ReservationController = require("../controllers/reservationController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// All reservation routes require authentication
router.post("/", requireAuth, ReservationController.create);
router.get("/", requireAuth, ReservationController.list);
router.patch("/:id/cancel", requireAuth, ReservationController.cancel);

module.exports = router;
