const Reservation = require("../models/Reservation");
const Room = require("../models/Room");
const {
  ValidationError,
  NotFoundError,
  ConflictError,
} = require("../utils/errors");
const {
  validateDateString,
  validatePagination,
} = require("../utils/validators");

class ReservationService {
  async createReservation({
    userId,
    room_id,
    date,
    start_time,
    end_time,
    purpose,
  }) {
    // Validations
    if (!room_id || !date || !start_time || !end_time || !purpose) {
      throw new ValidationError("Todos los campos son requeridos");
    }

    if (!validateDateString(date)) {
      throw new ValidationError("Formato de fecha inválido (use YYYY-MM-DD)");
    }

    // Validate room exists
    const room = await Room.findById(room_id);
    if (!room) {
      throw new NotFoundError("Sala no encontrada");
    }

    if (!room.is_available) {
      throw new ValidationError("La sala no está disponible");
    }

    // Create the datetime strings for the model
    const startDateTime = `${date}T${start_time}:00Z`;
    const endDateTime = `${date}T${end_time}:00Z`;

    // Let the model handle the creation and validation
    const reservation = await Reservation.create({
      roomId: room_id,
      userId,
      start: startDateTime,
      end: endDateTime,
    });

    return reservation;
  }

  async getAllReservations({ page = 1, size = 10, roomId, date, userId }) {
    const { page: validPage, size: validSize } = validatePagination(page, size);

    const filters = {};
    if (roomId) filters.roomId = parseInt(roomId);
    if (date) {
      if (!validateDateString(date)) {
        throw new ValidationError("Formato de fecha inválido (use YYYY-MM-DD)");
      }
      filters.date = date;
    }
    if (userId) filters.userId = parseInt(userId);

    const result = await Reservation.findAll({
      ...filters,
      page: validPage,
      size: validSize,
    });

    return result;
  }

  async getReservationById(reservationId) {
    const reservation = await Reservation.findById(reservationId);
    if (!reservation) {
      throw new NotFoundError("Reserva no encontrada");
    }
    return reservation;
  }

  async getUserReservations(userId, { page = 1, size = 10 }) {
    const { page: validPage, size: validSize } = validatePagination(page, size);

    const result = await Reservation.findByUser(userId, {
      page: validPage,
      size: validSize,
    });

    return result;
  }

  async cancelReservation(reservationId, userId, isAdmin = false) {
    const reservation = await Reservation.findById(reservationId);
    if (!reservation) {
      throw new NotFoundError("Reserva no encontrada");
    }

    // Check permissions
    if (reservation.user_id !== userId && !isAdmin) {
      throw new ValidationError("No tienes permiso para cancelar esta reserva");
    }

    if (reservation.status === "CANCELLED") {
      throw new ValidationError("La reserva ya está cancelada");
    }

    // Check if cancellation is allowed (at least 30 minutes before)
    const reservationDateTime = new Date(
      `${reservation.date}T${reservation.start_time}`
    );
    const now = new Date();
    const minutesUntilReservation = (reservationDateTime - now) / (1000 * 60);

    if (
      minutesUntilReservation < Reservation.MIN_CANCELLATION_MINUTES &&
      !isAdmin
    ) {
      throw new ValidationError(
        `Las reservas deben cancelarse con al menos ${Reservation.MIN_CANCELLATION_MINUTES} minutos de anticipación`
      );
    }

    const cancelled = await Reservation.cancel(reservationId, userId, isAdmin);
    return cancelled;
  }

  async getRoomAvailability(roomId, date) {
    if (!validateDateString(date)) {
      throw new ValidationError("Formato de fecha inválido (use YYYY-MM-DD)");
    }

    const room = await Room.findById(roomId);
    if (!room) {
      throw new NotFoundError("Sala no encontrada");
    }

    const availability = await Reservation.getAvailability(roomId, date);
    return availability;
  }
}

module.exports = new ReservationService();
