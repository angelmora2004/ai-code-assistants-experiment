const pool = require('../config/database');
const { ValidationError, NotFoundError, ConflictError } = require('../utils/errors');
const { validateDateTime } = require('../utils/validators');

class Reservation {
  static ALLOWED_START_HOUR = 8;
  static ALLOWED_END_HOUR = 20;
  static MAX_ACTIVE_RESERVATIONS = 2;
  static MAX_HOURS_PER_DAY = 3;
  static MIN_CANCELLATION_MINUTES = 30;

  static async create({ roomId, userId, start, end }) {
    const startDate = validateDateTime(start);
    const endDate = validateDateTime(end);

    // Validate time range
    if (endDate <= startDate) {
      throw new ValidationError('End time must be after start time');
    }

    // Validate allowed hours (08:00 - 20:00 UTC)
    const startHour = startDate.getUTCHours();
    const startMinute = startDate.getUTCMinutes();
    const endHour = endDate.getUTCHours();
    const endMinute = endDate.getUTCMinutes();

    if (startHour < this.ALLOWED_START_HOUR || 
        (startHour === this.ALLOWED_START_HOUR && startMinute < 0)) {
      throw new ValidationError(`Reservations must start at or after ${this.ALLOWED_START_HOUR}:00 UTC`);
    }

    if (endHour > this.ALLOWED_END_HOUR || 
        (endHour === this.ALLOWED_END_HOUR && endMinute > 0)) {
      throw new ValidationError(`Reservations must end at or before ${this.ALLOWED_END_HOUR}:00 UTC`);
    }

    // Check if room exists
    const roomCheck = await pool.query('SELECT id FROM rooms WHERE id = $1', [roomId]);
    if (roomCheck.rows.length === 0) {
      throw new NotFoundError('Room not found');
    }

    // Check for overlapping reservations
    const overlapCheck = await pool.query(
      `SELECT id FROM reservations 
       WHERE room_id = $1 
       AND status != 'CANCELLED'
       AND (
         (start_time < $3 AND end_time > $2) OR
         (start_time >= $2 AND start_time < $3) OR
         (end_time > $2 AND end_time <= $3)
       )`,
      [roomId, start, end]
    );

    if (overlapCheck.rows.length > 0) {
      throw new ConflictError('The room is already reserved for the selected time slot');
    }

    // Check user's active reservations count
    const activeReservationsCheck = await pool.query(
      `SELECT COUNT(*) as count FROM reservations 
       WHERE user_id = $1 
       AND status IN ('PENDING', 'CONFIRMED')
       AND end_time > NOW()`,
      [userId]
    );

    const activeCount = parseInt(activeReservationsCheck.rows[0].count);
    if (activeCount >= this.MAX_ACTIVE_RESERVATIONS) {
      throw new ValidationError(`You cannot have more than ${this.MAX_ACTIVE_RESERVATIONS} active reservations`);
    }

    // Check user's total hours for the day
    const dayStart = new Date(startDate);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(startDate);
    dayEnd.setUTCHours(23, 59, 59, 999);

    const dayHoursCheck = await pool.query(
      `SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (end_time - start_time))/3600), 0) as total_hours
       FROM reservations 
       WHERE user_id = $1 
       AND status != 'CANCELLED'
       AND start_time >= $2 
       AND start_time < $3`,
      [userId, dayStart.toISOString(), dayEnd.toISOString()]
    );

    const totalHours = parseFloat(dayHoursCheck.rows[0].total_hours);
    const requestedHours = (endDate - startDate) / (1000 * 60 * 60);

    if (totalHours + requestedHours > this.MAX_HOURS_PER_DAY) {
      throw new ValidationError(`You cannot reserve more than ${this.MAX_HOURS_PER_DAY} hours per day. You have ${totalHours.toFixed(2)} hours already reserved.`);
    }

    // Create reservation
    const result = await pool.query(
      `INSERT INTO reservations (room_id, user_id, start_time, end_time, status) 
       VALUES ($1, $2, $3, $4, 'CONFIRMED') 
       RETURNING *`,
      [roomId, userId, start, end]
    );

    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT r.*, 
              u.name as user_name, u.email as user_email,
              rm.name as room_name
       FROM reservations r
       JOIN users u ON r.user_id = u.id
       JOIN rooms rm ON r.room_id = rm.id
       WHERE r.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async findAll({ roomId, date, userId, page = 1, size = 10 }) {
    let query = `
      SELECT r.*, 
             u.name as user_name, u.email as user_email,
             rm.name as room_name
      FROM reservations r
      JOIN users u ON r.user_id = u.id
      JOIN rooms rm ON r.room_id = rm.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (roomId) {
      paramCount++;
      query += ` AND r.room_id = $${paramCount}`;
      params.push(roomId);
    }

    if (date) {
      const dayStart = new Date(date);
      dayStart.setUTCHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setUTCHours(23, 59, 59, 999);

      paramCount++;
      query += ` AND r.start_time >= $${paramCount}`;
      params.push(dayStart.toISOString());
      
      paramCount++;
      query += ` AND r.start_time < $${paramCount}`;
      params.push(dayEnd.toISOString());
    }

    if (userId) {
      paramCount++;
      query += ` AND r.user_id = $${paramCount}`;
      params.push(userId);
    }

    // Count total
    const countResult = await pool.query(
      query.replace(/SELECT r\.\*, .*? FROM/, 'SELECT COUNT(*) FROM'),
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Add pagination
    query += ` ORDER BY r.start_time DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(size, (page - 1) * size);

    const result = await pool.query(query, params);

    return {
      data: result.rows,
      pagination: {
        page,
        size,
        total,
        totalPages: Math.ceil(total / size)
      }
    };
  }

  static async findByUser(userId, { page = 1, size = 10 }) {
    const query = `
      SELECT r.*, 
             rm.name as room_name, rm.capacity, rm.resources
      FROM reservations r
      JOIN rooms rm ON r.room_id = rm.id
      WHERE r.user_id = $1
      ORDER BY r.start_time DESC
      LIMIT $2 OFFSET $3
    `;

    const countQuery = `
      SELECT COUNT(*) FROM reservations WHERE user_id = $1
    `;

    const [result, countResult] = await Promise.all([
      pool.query(query, [userId, size, (page - 1) * size]),
      pool.query(countQuery, [userId])
    ]);

    const reservations = result.rows.map(row => ({
      ...row,
      resources: Array.isArray(row.resources) ? row.resources : (typeof row.resources === 'string' ? JSON.parse(row.resources) : [])
    }));

    const total = parseInt(countResult.rows[0].count);

    return {
      data: reservations,
      pagination: {
        page,
        size,
        total,
        totalPages: Math.ceil(total / size)
      }
    };
  }

  static async cancel(id, userId, isAdmin = false) {
    const reservation = await this.findById(id);
    
    if (!reservation) {
      throw new NotFoundError('Reservation not found');
    }

    if (!isAdmin && reservation.user_id !== userId) {
      throw new ValidationError('You can only cancel your own reservations');
    }

    if (reservation.status === 'CANCELLED') {
      throw new ValidationError('Reservation is already cancelled');
    }

    // Check if cancellation is allowed (30 minutes before start)
    const now = new Date();
    const startTime = new Date(reservation.start_time);
    const minutesUntilStart = (startTime - now) / (1000 * 60);

    if (minutesUntilStart < this.MIN_CANCELLATION_MINUTES) {
      throw new ValidationError(`Cancellation must be done at least ${this.MIN_CANCELLATION_MINUTES} minutes before the reservation start time`);
    }

    const result = await pool.query(
      `UPDATE reservations 
       SET status = 'CANCELLED', updated_at = NOW() 
       WHERE id = $1 
       RETURNING *`,
      [id]
    );

    return result.rows[0];
  }

  static async getAvailability(roomId, date) {
    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      throw new ValidationError('Invalid date format. Use YYYY-MM-DD');
    }

    // Check if room exists
    const roomCheck = await pool.query('SELECT id FROM rooms WHERE id = $1', [roomId]);
    if (roomCheck.rows.length === 0) {
      throw new NotFoundError('Room not found');
    }

    // Get all reservations for the day
    const dayStart = new Date(date + 'T00:00:00.000Z');
    const dayEnd = new Date(date + 'T23:59:59.999Z');

    const result = await pool.query(
      `SELECT start_time, end_time 
       FROM reservations 
       WHERE room_id = $1 
       AND status != 'CANCELLED'
       AND start_time >= $2 
       AND start_time < $3
       ORDER BY start_time`,
      [roomId, dayStart.toISOString(), dayEnd.toISOString()]
    );

    const occupied = result.rows.map(row => ({
      start: row.start_time,
      end: row.end_time
    }));

    // Calculate free slots
    const workdayStart = new Date(date + `T0${this.ALLOWED_START_HOUR}:00:00.000Z`);
    const workdayEnd = new Date(date + `T${this.ALLOWED_END_HOUR}:00:00.000Z`);

    const free = [];
    let currentStart = workdayStart;

    for (const reservation of occupied) {
      const resStart = new Date(reservation.start);
      if (currentStart < resStart) {
        free.push({
          start: currentStart.toISOString(),
          end: resStart.toISOString()
        });
      }
      currentStart = new Date(reservation.end);
    }

    if (currentStart < workdayEnd) {
      free.push({
        start: currentStart.toISOString(),
        end: workdayEnd.toISOString()
      });
    }

    return { occupied, free };
  }
}

module.exports = Reservation;