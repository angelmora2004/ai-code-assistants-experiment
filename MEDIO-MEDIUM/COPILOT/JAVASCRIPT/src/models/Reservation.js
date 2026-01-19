const pool = require("../config/database");

class Reservation {
  /**
   * Create a new reservation
   */
  static async create({
    roomId,
    userId,
    startTime,
    endTime,
    status = "PENDING",
  }) {
    const result = await pool.query(
      `INSERT INTO reservations (room_id, user_id, start_time, end_time, status) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING id, room_id, user_id, start_time, end_time, status, created_at, updated_at`,
      [roomId, userId, startTime, endTime, status]
    );

    return result.rows[0];
  }

  /**
   * Find reservation by ID
   */
  static async findById(id) {
    const result = await pool.query(
      `SELECT r.id, r.room_id, r.user_id, r.start_time, r.end_time, r.status, r.created_at, r.updated_at,
              rm.name as room_name, u.name as user_name, u.email as user_email
       FROM reservations r
       JOIN rooms rm ON r.room_id = rm.id
       JOIN users u ON r.user_id = u.id
       WHERE r.id = $1`,
      [id]
    );

    return result.rows[0];
  }

  /**
   * Update reservation status
   */
  static async updateStatus(id, status) {
    const result = await pool.query(
      `UPDATE reservations SET status = $1 
       WHERE id = $2 
       RETURNING id, room_id, user_id, start_time, end_time, status, created_at, updated_at`,
      [status, id]
    );

    return result.rows[0];
  }

  /**
   * Find all reservations with filters and pagination
   */
  static async findAll({ roomId, date, userId, page = 1, size = 10 }) {
    const conditions = [];
    const values = [];
    let paramCount = 1;

    if (roomId) {
      conditions.push(`r.room_id = $${paramCount++}`);
      values.push(roomId);
    }

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setUTCHours(23, 59, 59, 999);

      conditions.push(
        `r.start_time >= $${paramCount++} AND r.start_time <= $${paramCount++}`
      );
      values.push(startOfDay.toISOString(), endOfDay.toISOString());
    }

    if (userId) {
      conditions.push(`r.user_id = $${paramCount++}`);
      values.push(userId);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM reservations r ${whereClause}`,
      values
    );
    const total = parseInt(countResult.rows[0].count);

    // Get paginated results
    const offset = (page - 1) * size;
    values.push(size, offset);

    const result = await pool.query(
      `SELECT r.id, r.room_id, r.user_id, r.start_time, r.end_time, r.status, r.created_at, r.updated_at,
              rm.name as room_name, u.name as user_name, u.email as user_email
       FROM reservations r
       JOIN rooms rm ON r.room_id = rm.id
       JOIN users u ON r.user_id = u.id
       ${whereClause} 
       ORDER BY r.start_time DESC 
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

  /**
   * Find overlapping reservations for a room
   */
  static async findOverlapping(roomId, startTime, endTime, excludeId = null) {
    let query = `
      SELECT id, room_id, user_id, start_time, end_time, status 
      FROM reservations 
      WHERE room_id = $1 
        AND status != 'CANCELLED'
        AND start_time < $3 
        AND end_time > $2
    `;

    const values = [roomId, startTime, endTime];

    if (excludeId) {
      query += " AND id != $4";
      values.push(excludeId);
    }

    const result = await pool.query(query, values);
    return result.rows;
  }

  /**
   * Count active reservations for a user
   */
  static async countActiveReservations(userId) {
    const result = await pool.query(
      `SELECT COUNT(*) FROM reservations 
       WHERE user_id = $1 
         AND status IN ('PENDING', 'CONFIRMED')
         AND end_time > NOW()`,
      [userId]
    );

    return parseInt(result.rows[0].count);
  }

  /**
   * Get total hours reserved by user for a specific date
   */
  static async getTotalHoursForUserOnDate(userId, date) {
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const result = await pool.query(
      `SELECT start_time, end_time 
       FROM reservations 
       WHERE user_id = $1 
         AND status IN ('PENDING', 'CONFIRMED')
         AND start_time >= $2 
         AND start_time <= $3`,
      [userId, startOfDay.toISOString(), endOfDay.toISOString()]
    );

    let totalHours = 0;
    result.rows.forEach((row) => {
      const start = new Date(row.start_time);
      const end = new Date(row.end_time);
      totalHours += (end - start) / (1000 * 60 * 60);
    });

    return totalHours;
  }

  /**
   * Get occupied time slots for a room on a specific date
   */
  static async getOccupiedSlots(roomId, date) {
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const result = await pool.query(
      `SELECT start_time, end_time, status 
       FROM reservations 
       WHERE room_id = $1 
         AND status != 'CANCELLED'
         AND start_time < $3 
         AND end_time > $2
       ORDER BY start_time`,
      [roomId, startOfDay.toISOString(), endOfDay.toISOString()]
    );

    return result.rows;
  }
}

module.exports = Reservation;
