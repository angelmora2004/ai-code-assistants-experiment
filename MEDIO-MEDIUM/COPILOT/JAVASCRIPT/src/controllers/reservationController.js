const Reservation = require("../models/Reservation");
const Room = require("../models/Room");
const dateUtils = require("../utils/dateUtils");

class ReservationController {
  /**
   * Create a new reservation
   */
  static async create(req, res) {
    try {
      const { roomId, start, end } = req.body;
      const userId = req.user.id;

      // Validation
      if (!roomId || !start || !end) {
        return res
          .status(400)
          .json({ error: "Room ID, start time and end time are required" });
      }

      // Validate room exists
      const room = await Room.findById(roomId);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      // Parse dates
      let startTime, endTime;
      try {
        startTime = dateUtils.parseISODate(start);
        endTime = dateUtils.parseISODate(end);
      } catch (error) {
        return res
          .status(400)
          .json({ error: "Invalid date format. Use ISO-8601 format" });
      }

      // Validate time range
      if (endTime <= startTime) {
        return res
          .status(400)
          .json({ error: "End time must be after start time" });
      }

      // Check if start time is in the past
      if (dateUtils.isInPast(startTime)) {
        return res
          .status(400)
          .json({ error: "Cannot create reservation in the past" });
      }

      // Validate allowed hours (08:00-20:00 UTC)
      if (!dateUtils.isWithinAllowedHours(startTime)) {
        return res
          .status(400)
          .json({ error: "Start time must be between 08:00 and 20:00 UTC" });
      }

      if (dateUtils.endsAfterAllowedHours(endTime)) {
        return res
          .status(400)
          .json({ error: "End time must be before or at 20:00 UTC" });
      }

      // Check for overlapping reservations
      const overlapping = await Reservation.findOverlapping(roomId, start, end);
      if (overlapping.length > 0) {
        return res.status(409).json({
          error: "This time slot conflicts with an existing reservation",
          conflictingReservations: overlapping.map((r) => ({
            id: r.id,
            start: r.start_time,
            end: r.end_time,
          })),
        });
      }

      // Check user's active reservations limit (max 2)
      const activeCount = await Reservation.countActiveReservations(userId);
      if (activeCount >= 2) {
        return res.status(400).json({
          error:
            "You have reached the maximum number of active reservations (2)",
        });
      }

      // Check user's daily hours limit (max 3 hours per day)
      const dateString = dateUtils.getDateString(startTime);
      const totalHours = await Reservation.getTotalHoursForUserOnDate(
        userId,
        dateString
      );
      const newDuration = dateUtils.getDurationInHours(startTime, endTime);

      if (totalHours + newDuration > 3) {
        return res.status(400).json({
          error: `You have exceeded the maximum daily reservation hours. Already reserved: ${totalHours.toFixed(
            2
          )}h, requested: ${newDuration.toFixed(2)}h, limit: 3h`,
        });
      }

      // Create reservation
      const reservation = await Reservation.create({
        roomId,
        userId,
        startTime: start,
        endTime: end,
        status: "CONFIRMED",
      });

      // Fetch full reservation details
      const fullReservation = await Reservation.findById(reservation.id);

      res.status(201).json(fullReservation);
    } catch (error) {
      console.error("Create reservation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Get all reservations with filters and pagination
   */
  static async list(req, res) {
    try {
      const { roomId, date, page = 1, size = 10 } = req.query;

      const result = await Reservation.findAll({
        roomId: roomId ? parseInt(roomId) : undefined,
        date,
        page: parseInt(page),
        size: parseInt(size),
      });

      res.json(result);
    } catch (error) {
      console.error("List reservations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Get current user's reservations
   */
  static async myReservations(req, res) {
    try {
      const userId = req.user.id;
      const { page = 1, size = 10 } = req.query;

      const result = await Reservation.findAll({
        userId,
        page: parseInt(page),
        size: parseInt(size),
      });

      res.json(result);
    } catch (error) {
      console.error("My reservations error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Cancel a reservation
   */
  static async cancel(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const isAdmin = req.user.role === "ADMIN";

      // Find reservation
      const reservation = await Reservation.findById(id);
      if (!reservation) {
        return res.status(404).json({ error: "Reservation not found" });
      }

      // Check ownership (users can only cancel their own, admins can cancel any)
      if (!isAdmin && reservation.user_id !== userId) {
        return res
          .status(403)
          .json({ error: "You can only cancel your own reservations" });
      }

      // Check if already cancelled
      if (reservation.status === "CANCELLED") {
        return res
          .status(400)
          .json({ error: "Reservation is already cancelled" });
      }

      // Check if cancellation is allowed (at least 30 minutes before start)
      if (!dateUtils.canCancel(reservation.start_time)) {
        return res.status(400).json({
          error:
            "Cancellation must be done at least 30 minutes before the reservation start time",
        });
      }

      // Update status
      const updated = await Reservation.updateStatus(id, "CANCELLED");
      const fullReservation = await Reservation.findById(updated.id);

      res.json(fullReservation);
    } catch (error) {
      console.error("Cancel reservation error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Get room availability for a specific date
   */
  static async availability(req, res) {
    try {
      const { id } = req.params;
      const { date } = req.query;

      if (!date) {
        return res
          .status(400)
          .json({ error: "Date parameter is required (YYYY-MM-DD)" });
      }

      // Validate room exists
      const room = await Room.findById(id);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(date)) {
        return res
          .status(400)
          .json({ error: "Invalid date format. Use YYYY-MM-DD" });
      }

      // Get occupied slots
      const occupiedSlots = await Reservation.getOccupiedSlots(id, date);

      // Build availability response
      const workingHoursStart = 8; // 08:00 UTC
      const workingHoursEnd = 20; // 20:00 UTC

      const dateObj = new Date(date + "T00:00:00.000Z");
      const availableSlots = [];
      const occupied = occupiedSlots.map((slot) => ({
        start: new Date(slot.start_time).toISOString(),
        end: new Date(slot.end_time).toISOString(),
        status: slot.status,
      }));

      // Calculate free slots
      if (occupied.length === 0) {
        // Entire day is free
        const start = new Date(dateObj);
        start.setUTCHours(workingHoursStart, 0, 0, 0);
        const end = new Date(dateObj);
        end.setUTCHours(workingHoursEnd, 0, 0, 0);
        availableSlots.push({
          start: start.toISOString(),
          end: end.toISOString(),
        });
      } else {
        // Sort occupied slots
        occupied.sort((a, b) => new Date(a.start) - new Date(b.start));

        // Check if there's free time before first reservation
        const firstStart = new Date(occupied[0].start);
        const dayStart = new Date(dateObj);
        dayStart.setUTCHours(workingHoursStart, 0, 0, 0);

        if (firstStart > dayStart) {
          availableSlots.push({
            start: dayStart.toISOString(),
            end: occupied[0].start,
          });
        }

        // Check gaps between reservations
        for (let i = 0; i < occupied.length - 1; i++) {
          const currentEnd = new Date(occupied[i].end);
          const nextStart = new Date(occupied[i + 1].start);

          if (nextStart > currentEnd) {
            availableSlots.push({
              start: occupied[i].end,
              end: occupied[i + 1].start,
            });
          }
        }

        // Check if there's free time after last reservation
        const lastEnd = new Date(occupied[occupied.length - 1].end);
        const dayEnd = new Date(dateObj);
        dayEnd.setUTCHours(workingHoursEnd, 0, 0, 0);

        if (lastEnd < dayEnd) {
          availableSlots.push({
            start: occupied[occupied.length - 1].end,
            end: dayEnd.toISOString(),
          });
        }
      }

      res.json({
        roomId: parseInt(id),
        roomName: room.name,
        date,
        workingHours: {
          start: `${workingHoursStart.toString().padStart(2, "0")}:00 UTC`,
          end: `${workingHoursEnd.toString().padStart(2, "0")}:00 UTC`,
        },
        occupied,
        available: availableSlots,
      });
    } catch (error) {
      console.error("Availability error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
}

module.exports = ReservationController;
