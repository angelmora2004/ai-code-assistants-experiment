const { authenticate, requireRole } = require("../middleware/auth");
const roomController = require("../controllers/roomController");
const express = require("express");
const router = express.Router();

// Rutas públicas (sin autenticación)
router.get("/", (req, res, next) => {
  roomController.getRooms(req, res).catch(next);
});

router.get("/:id", (req, res, next) => {
  roomController.getRoom(req, res).catch(next);
});

router.get("/:id/availability", (req, res, next) => {
  roomController.getRoomAvailability(req, res).catch(next);
});

// Rutas protegidas (solo ADMIN)
router.post("/", authenticate, requireRole("ADMIN"), (req, res, next) => {
  roomController.createRoom(req, res).catch(next);
});

router.put("/:id", authenticate, requireRole("ADMIN"), (req, res, next) => {
  roomController.updateRoom(req, res).catch(next);
});

router.patch("/:id", authenticate, requireRole("ADMIN"), (req, res, next) => {
  roomController.updateRoom(req, res).catch(next);
});

router.delete("/:id", authenticate, requireRole("ADMIN"), (req, res, next) => {
  roomController.deleteRoom(req, res).catch(next);
});

module.exports = router;
