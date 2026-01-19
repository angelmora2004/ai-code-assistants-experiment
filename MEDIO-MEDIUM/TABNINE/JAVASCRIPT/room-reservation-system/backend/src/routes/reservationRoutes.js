const express = require("express");
const { authenticate } = require("../middleware/auth");
const reservationService = require("../services/reservationService");
const router = express.Router();

router.post("/", authenticate, async (req, res, next) => {
  try {
    const reservation = await reservationService.createReservation({
      userId: req.user.id,
      ...req.body,
    });
    res.status(201).json(reservation);
  } catch (error) {
    next(error);
  }
});

// Must be before /:id route
router.get("/my-reservations", authenticate, async (req, res, next) => {
  try {
    const result = await reservationService.getUserReservations(
      req.user.id,
      req.query
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/", authenticate, async (req, res, next) => {
  try {
    const result = await reservationService.getAllReservations(req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const reservation = await reservationService.getReservationById(
      req.params.id
    );
    res.json(reservation);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/cancel", authenticate, async (req, res, next) => {
  try {
    const isAdmin = req.user.role === "ADMIN";
    const reservation = await reservationService.cancelReservation(
      req.params.id,
      req.user.id,
      isAdmin
    );
    res.json(reservation);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", authenticate, async (req, res, next) => {
  try {
    const isAdmin = req.user.role === "ADMIN";
    const reservation = await reservationService.cancelReservation(
      req.params.id,
      req.user.id,
      isAdmin
    );
    res.json(reservation);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
