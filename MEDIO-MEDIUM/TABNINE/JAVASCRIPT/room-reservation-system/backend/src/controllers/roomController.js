const Room = require("../models/Room");
const { validatePagination } = require("../utils/validators");

const createRoom = async (req, res) => {
  const { name, capacity, resources } = req.body;

  const room = await Room.create({ name, capacity, resources });

  res.status(201).json({
    message: "Room created successfully",
    room,
  });
};

const getRooms = async (req, res) => {
  const { search, minCapacity, resource, page, size } = req.query;

  const { page: validPage, size: validSize } = validatePagination(page, size);

  const result = await Room.findAll({
    search,
    minCapacity,
    resource,
    page: validPage,
    size: validSize,
  });

  res.json(result);
};

const getRoom = async (req, res) => {
  const { id } = req.params;

  const room = await Room.findById(id);

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  res.json(room);
};

const updateRoom = async (req, res) => {
  const { id } = req.params;
  const { name, capacity, resources, is_available } = req.body;

  const room = await Room.update(id, {
    name,
    capacity,
    resources,
    is_available,
  });

  res.json({
    message: "Room updated successfully",
    room,
  });
};

const deleteRoom = async (req, res) => {
  const { id } = req.params;

  await Room.delete(id);

  res.json({ message: "Room deleted successfully" });
};

module.exports = {
  createRoom,
  getRooms,
  getRoom,
  updateRoom,
  deleteRoom,
};
