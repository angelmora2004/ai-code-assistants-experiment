const express = require("express");
const venueController = require("../controllers/venueController");

const router = express.Router();

router.get("/", venueController.getVenues);
router.get("/:venueId", venueController.getVenueById);

module.exports = router;
