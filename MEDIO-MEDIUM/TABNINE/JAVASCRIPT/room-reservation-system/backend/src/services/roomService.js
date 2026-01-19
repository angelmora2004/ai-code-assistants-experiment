
const Room = require('../models/Room');
const { ValidationError, NotFoundError } = require('../utils/errors');
const { validatePagination } = require('../utils/validators');

class RoomService {
  async createRoom({ name, capacity, resources = [], is_available = true }) {
    if (!name || !capacity) {
      throw new ValidationError('Nombre y capacidad son requeridos');
    }

    if (capacity < 1) {
      throw new ValidationError('La capacidad debe ser mayor a 0');
    }

    if (name.trim().length === 0) {
      throw new ValidationError('El nombre no puede estar vacío');
    }

    const room = await Room.create({
      name: name.trim(),
      capacity,
      resources,
      is_available
    });

    return room;
  }

  async getAllRooms({ page = 1, size = 10, search, minCapacity, resource }) {
    // validatePagination ahora lanza excepciones directamente
    const { page: validPage, size: validSize } = validatePagination(page, size);

    const filters = {};
    if (search) filters.search = search.trim();
    if (minCapacity) filters.minCapacity = parseInt(minCapacity);
    if (resource) filters.resource = resource.trim();

    const result = await Room.findAll({
      ...filters,
      page: validPage,
      size: validSize
    });

    return result;
  }

  async getRoomById(roomId) {
    const room = await Room.findById(roomId);
    if (!room) {
      throw new NotFoundError('Sala no encontrada');
    }
    return room;
  }

  async updateRoom(roomId, { name, capacity, resources, is_available }) {
    const room = await Room.findById(roomId);
    if (!room) {
      throw new NotFoundError('Sala no encontrada');
    }

    if (capacity && capacity < 1) {
      throw new ValidationError('La capacidad debe ser mayor a 0');
    }

    if (name && name.trim().length === 0) {
      throw new ValidationError('El nombre no puede estar vacío');
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (capacity !== undefined) updateData.capacity = capacity;
    if (resources !== undefined) updateData.resources = resources;
    if (is_available !== undefined) updateData.is_available = is_available;

    const updatedRoom = await Room.update(roomId, updateData);
    return updatedRoom;
  }

  async deleteRoom(roomId) {
    const room = await Room.findById(roomId);
    if (!room) {
      throw new NotFoundError('Sala no encontrada');
    }

    await Room.delete(roomId);
    return { message: 'Sala eliminada exitosamente' };
  }

  async getRoomAvailability(roomId, date) {
    const room = await Room.findById(roomId);
    if (!room) {
      throw new NotFoundError('Sala no encontrada');
    }

    const availability = await Room.getAvailability(roomId, date);
    return availability;
  }
}

module.exports = new RoomService();