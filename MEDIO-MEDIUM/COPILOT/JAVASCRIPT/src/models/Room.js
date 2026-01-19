const pool = require("../config/database");

class Room {
  /**
   * Create a new room
   */
  static async create({ name, capacity, resources = [] }) {
    const result = await pool.query(
      "INSERT INTO rooms (name, capacity, resources) VALUES ($1, $2, $3) RETURNING id, name, capacity, resources, created_at, updated_at",
      [name, capacity, resources]
    );

    return result.rows[0];
  }

  /**
   * Find room by ID
   */
  static async findById(id) {
    const result = await pool.query(
      "SELECT id, name, capacity, resources, created_at, updated_at FROM rooms WHERE id = $1",
      [id]
    );

    return result.rows[0];
  }

  /**
   * Update room
   */
  static async update(id, { name, capacity, resources }) {
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      values.push(name);
    }
    if (capacity !== undefined) {
      updates.push(`capacity = $${paramCount++}`);
      values.push(capacity);
    }
    if (resources !== undefined) {
      updates.push(`resources = $${paramCount++}`);
      values.push(resources);
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const result = await pool.query(
      `UPDATE rooms SET ${updates.join(
        ", "
      )} WHERE id = $${paramCount} RETURNING id, name, capacity, resources, created_at, updated_at`,
      values
    );

    return result.rows[0];
  }

  /**
   * Delete room
   */
  static async delete(id) {
    const result = await pool.query(
      "DELETE FROM rooms WHERE id = $1 RETURNING id",
      [id]
    );

    return result.rows[0];
  }

  /**
   * Find all rooms with filters and pagination
   */
  static async findAll({ search, minCapacity, resource, page = 1, size = 10 }) {
    const conditions = [];
    const values = [];
    let paramCount = 1;

    if (search) {
      conditions.push(`name ILIKE $${paramCount++}`);
      values.push(`%${search}%`);
    }

    if (minCapacity) {
      conditions.push(`capacity >= $${paramCount++}`);
      values.push(minCapacity);
    }

    if (resource) {
      conditions.push(`$${paramCount++} = ANY(resources)`);
      values.push(resource);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM rooms ${whereClause}`,
      values
    );
    const total = parseInt(countResult.rows[0].count);

    // Get paginated results
    const offset = (page - 1) * size;
    values.push(size, offset);

    const result = await pool.query(
      `SELECT id, name, capacity, resources, created_at, updated_at 
       FROM rooms ${whereClause} 
       ORDER BY name 
       LIMIT $${paramCount++} OFFSET $${paramCount++}`,
      values
    );

    return {
      data: result.rows,
      pagination: {
        page,
        size,
        total,
        totalPages: Math.ceil(total / size),
      },
    };
  }
}

module.exports = Room;
