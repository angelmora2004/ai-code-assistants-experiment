const venueService = require("../services/venueService");

class VenueController {
  async getVenues(req, res, next) {
    try {
      const venues = await venueService.getVenues();
      res.json({ venues });
    } catch (error) {
      next(error);
    }
  }

  async getVenueById(req, res, next) {
    try {
      const { venueId } = req.params;
      const venue = await venueService.getVenueById(venueId);

      if (!venue) {
        return res.status(404).json({ error: "Venue not found" });
      }

      res.json({ venue });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new VenueController();
