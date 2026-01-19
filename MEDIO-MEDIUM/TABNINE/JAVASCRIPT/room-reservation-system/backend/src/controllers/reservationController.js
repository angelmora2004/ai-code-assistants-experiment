const Reservation = require('../models/Reservation');
const { validatePagination } = require('../utils/validators');

const createReservation = async (req, res) => {
  const { roomId, start, end } = req.body;
  const userId = req.session.userId;
  
  const reservation = await Reservation.create({
    roomId,
    userId,
    start,
    end
  });
  
  res.status(201).json({
    message: 'Reservation created successfully',
    reservation
  });
};

const getReservations = async (req, res) => {
  const { roomId, date, page, size } = req.query;
  
  const { page: validPage, size: validSize } = validatePagination(page, size);
  
  const result = await Reservation.findAll({
    roomId,
    date,
    page: validPage,
    size: validSize
  });
  
  res.json(result);
};

const getMyReservations = async (req, res) => {
  const userId = req.session.userId;
  const { page, size } = req.query;
  
  const { page: validPage, size: validSize } = validatePagination(page, size);
  
  const result = await Reservation.findByUser(userId, {
    page: validPage,
    size: validSize
  });
  
  res.json(result);
};

const cancelReservation = async (req, res) => {
  const { id } = req.params;
  const userId = req.session.userId;
  const isAdmin = req.session.userRole === 'ADMIN';
  
  const reservation = await Reservation.cancel(id, userId, isAdmin);
  
  res.json({
    message: 'Reservation cancelled successfully',
    reservation
  });
};

const getRoomAvailability = async (req, res) => {
  const { id } = req.params;
  const { date } = req.query;
  
  if (!date) {
    return res.status(400).json({ error: 'Date parameter is required (YYYY-MM-DD)' });
  }
  
  const availability = await Reservation.getAvailability(id, date);
  
  res.json(availability);
};

module.exports = {
  createReservation,
  getReservations,
  getMyReservations,
  cancelReservation,
  getRoomAvailability,
};