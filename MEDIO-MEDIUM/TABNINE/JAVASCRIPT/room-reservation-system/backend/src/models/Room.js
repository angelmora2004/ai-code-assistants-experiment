const pool = require("../config/database");
const { ValidationError, NotFoundError } = require("../utils/errors");

class Room {
  static async create({ name, capacity, resources = [] }) {
    if (!name || name.trim().length === 0) {
      throw new ValidationError("Room name is required");
    }

    if (!capacity || capacity < 1) {
      throw new ValidationError("Capacity must be at least 1");
    }

    if (!Array.isArray(resources)) {
      throw new ValidationError("Resources must be an array");
    }

    try {
      const result = await pool.query(
        `INSERT INTO rooms (name, capacity, resources) 
         VALUES ($1, $2, $3) 
         RETURNING *`,
        [name.trim(), capacity, JSON.stringify(resources)]
      );

      const room = result.rows[0];
      room.resources = this.parseResources(room.resources);
      return room;
    } catch (error) {
      if (error.code === "23505") {
        throw new ValidationError("Room name already exists");
      }
      throw error;
    }
  }

  static async findAll({ search, minCapacity, resource, page = 1, size = 10 }) {
    let query = `
      SELECT * FROM rooms
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      query += ` AND name ILIKE $${paramCount}`;
      params.push(`%${search}%`);
    }

    if (minCapacity) {
      paramCount++;
      query += ` AND capacity >= $${paramCount}`;
      params.push(minCapacity);
    }

    if (resource) {
      paramCount++;
      query += ` AND resources::text ILIKE $${paramCount}`;
      params.push(`%${resource}%`);
    }

    const countQuery = query.replace("SELECT *", "SELECT COUNT(*)");

    query += ` ORDER BY name`;
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    params.push(size);

    paramCount++;
    query += ` OFFSET $${paramCount}`;
    params.push((page - 1) * size);

    const [result, countResult] = await Promise.all([
      pool.query(query, params),
      pool.query(countQuery, params.slice(0, -2)),
    ]);

    const rooms = result.rows.map((row) => ({
      ...row,
      resources: this.parseResources(row.resources),
    }));

    const total = parseInt(countResult.rows[0].count);

    return {
      data: rooms,
      pagination: {
        page,
        size,
        total,
        totalPages: Math.ceil(total / size),
      },
    };
  }

  static async findById(id) {
    const result = await pool.query("SELECT * FROM rooms WHERE id = $1", [id]);

    if (result.rows.length === 0) {
      return null;
    }

    const room = result.rows[0];
    room.resources = this.parseResources(room.resources);
    return room;
  }

  static async update(id, { name, capacity, resources, is_available }) {
    const updates = [];
    const params = [];
    let paramCount = 0;

    if (name !== undefined) {
      paramCount++;
      updates.push(`name = $${paramCount}`);
      params.push(name.trim());
    }

    if (capacity !== undefined) {
      paramCount++;
      updates.push(`capacity = $${paramCount}`);
      params.push(capacity);
    }

    if (resources !== undefined) {
      paramCount++;
      updates.push(`resources = $${paramCount}`);
      params.push(JSON.stringify(resources));
    }

    if (is_available !== undefined) {
      paramCount++;
      updates.push(`is_available = $${paramCount}`);
      params.push(is_available);
    }

    if (updates.length === 0) {
      throw new ValidationError("No fields to update");
    }

    paramCount++;
    params.push(id);

    const result = await pool.query(
      `UPDATE rooms 
       SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${paramCount}
       RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      throw new NotFoundError("Room not found");
    }

    const room = result.rows[0];
    room.resources = this.parseResources(room.resources);
    return room;
  }

  static async delete(id) {
    const result = await pool.query(
      "DELETE FROM rooms WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError("Room not found");
    }

    return true;
  }

  static async getAvailability(roomId, date) {
    const query = `
      SELECT start_time, end_time
      FROM reservations
      WHERE room_id = $1
        AND DATE(start_time) = $2
        AND status = 'CONFIRMED'
      ORDER BY start_time
    `;

    const result = await pool.query(query, [roomId, date]);
    return result.rows;
  }

  // Helper method to safely parse resources
  static parseResources(resources) {
    if (!resources) return [];

    // Si ya es un array, retornarlo
    if (Array.isArray(resources)) return resources;

    // Si es un string, intentar parsearlo
    if (typeof resources === "string") {
      try {
        // Intentar parsear como JSON
        const parsed = JSON.parse(resources);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        // Si falla, asumir que es texto separado por comas
        return resources
          .split(",")
          .map((r) => r.trim())
          .filter((r) => r);
      }
    }

    return [];
  }
}
module.exports = Room;
