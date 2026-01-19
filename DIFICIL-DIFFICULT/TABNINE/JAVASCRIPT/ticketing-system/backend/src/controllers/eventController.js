const eventService = require("../services/eventService");

class EventController {
  async getEvents(req, res, next) {
    try {
      const events = await eventService.getEvents();
      res.json({ events });
    } catch (error) {
      next(error);
    }
  }

  async getEventById(req, res, next) {
    try {
      const { eventId } = req.params;
      const event = await eventService.getEventById(eventId);

      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }

      res.json({ event });
    } catch (error) {
      next(error);
    }
  }

  async getEventSeats(req, res, next) {
    try {
      const { eventId } = req.params;
      const seats = await eventService.getEventSeats(eventId);

      res.json({ seats });
    } catch (error) {
      next(error);
    }
  }

  async createEvent(req, res, next) {
    try {
      const { venueId, name, startAt, highDemand, priceTiers, totalSeats } =
        req.body;

      if (!venueId || !name || !startAt || !priceTiers || !totalSeats) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const eventId = await eventService.createEvent(
        venueId,
        name,
        startAt,
        highDemand || false,
        priceTiers,
        totalSeats
      );

      res.status(201).json({
        message: "Event created successfully",
        eventId,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateEvent(req, res, next) {
    try {
      const { eventId } = req.params;
      const { name, startAt, highDemand } = req.body;

      if (!name || !startAt) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const updated = await eventService.updateEvent(eventId, {
        name,
        startAt,
        highDemand: highDemand || false,
      });

      if (!updated) {
        return res.status(404).json({ error: "Event not found" });
      }

      res.json({
        message: "Event updated successfully",
        eventId,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteEvent(req, res, next) {
    try {
      const { eventId } = req.params;

      const deleted = await eventService.deleteEvent(eventId);

      if (!deleted) {
        return res.status(404).json({ error: "Event not found" });
      }

      res.json({
        message: "Event deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new EventController();
