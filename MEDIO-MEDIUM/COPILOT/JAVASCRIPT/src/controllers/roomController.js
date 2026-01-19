const Room = require("../models/Room");

class RoomController {
  /**
   * Get all rooms with filters and pagination
   */
  static async list(req, res) {
    try {
      const { search, minCapacity, resource, page = 1, size = 10 } = req.query;

      const result = await Room.findAll({
        search,
        minCapacity: minCapacity ? parseInt(minCapacity) : undefined,
        resource,
        page: parseInt(page),
        size: parseInt(size),
      });

      res.json(result);
    } catch (error) {
      console.error("List rooms error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Get room by ID
   */
  static async getById(req, res) {
    try {
      const { id } = req.params;

      const room = await Room.findById(id);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      res.json(room);
    } catch (error) {
      console.error("Get room error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Create a new room (admin only)
   */
  static async create(req, res) {
    try {
      const { name, capacity, resources } = req.body;

      // Validation
      if (!name || !capacity) {
        return res
          .status(400)
          .json({ error: "Name and capacity are required" });
      }

      if (capacity <= 0) {
        return res
          .status(400)
          .json({ error: "Capacity must be greater than 0" });
      }

      if (resources && !Array.isArray(resources)) {
        return res.status(400).json({ error: "Resources must be an array" });
      }

      const room = await Room.create({
        name,
        capacity,
        resources: resources || [],
      });

      res.status(201).json(room);
    } catch (error) {
      console.error("Create room error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Update room (admin only)
   */
  static async update(req, res) {
    try {
      const { id } = req.params;
      const { name, capacity, resources } = req.body;

      // Check if room exists
      const existing = await Room.findById(id);
      if (!existing) {
        return res.status(404).json({ error: "Room not found" });
      }

      // Validation
      if (capacity !== undefined && capacity <= 0) {
        return res
          .status(400)
          .json({ error: "Capacity must be greater than 0" });
      }

      if (resources !== undefined && !Array.isArray(resources)) {
        return res.status(400).json({ error: "Resources must be an array" });
      }

      const room = await Room.update(id, { name, capacity, resources });

      res.json(room);
    } catch (error) {
      console.error("Update room error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * Delete room (admin only)
   */
  static async delete(req, res) {
    try {
      const { id } = req.params;

      const room = await Room.findById(id);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      await Room.delete(id);

      res.json({ message: "Room deleted successfully" });
    } catch (error) {
      console.error("Delete room error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
}

module.exports = RoomController;
