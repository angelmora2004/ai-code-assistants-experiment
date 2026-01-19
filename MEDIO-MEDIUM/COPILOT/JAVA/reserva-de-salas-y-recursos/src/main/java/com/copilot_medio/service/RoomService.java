package com.copilot_medio.service;

import com.copilot_medio.model.Room;
import com.copilot_medio.repository.RoomRepository;

import java.util.List;
import java.util.Optional;

public class RoomService {
    private final RoomRepository roomRepository;

    public RoomService(RoomRepository roomRepository) {
        this.roomRepository = roomRepository;
    }

    public List<Room> getAllRooms(int page, int size, String search, Integer minCapacity, String resource) {
        if (page < 0 || size <= 0) {
            throw new IllegalArgumentException("Invalid pagination parameters");
        }
        return roomRepository.findAll(page, size, search, minCapacity, resource);
    }

    public long countRooms(String search, Integer minCapacity, String resource) {
        return roomRepository.count(search, minCapacity, resource);
    }

    public Optional<Room> getRoomById(Long id) {
        return roomRepository.findById(id);
    }

    public Room createRoom(Room room) {
        validateRoom(room);
        room.setId(null); // Ensure it's a new room
        return roomRepository.save(room);
    }

    public Room updateRoom(Long id, Room room) {
        Optional<Room> existingRoom = roomRepository.findById(id);
        if (existingRoom.isEmpty()) {
            throw new IllegalArgumentException("Room not found");
        }
        validateRoom(room);
        room.setId(id);
        return roomRepository.save(room);
    }

    public void deleteRoom(Long id) {
        Optional<Room> room = roomRepository.findById(id);
        if (room.isEmpty()) {
            throw new IllegalArgumentException("Room not found");
        }
        roomRepository.delete(id);
    }

    private void validateRoom(Room room) {
        if (room.getName() == null || room.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Room name is required");
        }
        if (room.getCapacity() == null || room.getCapacity() <= 0) {
            throw new IllegalArgumentException("Room capacity must be positive");
        }
        if (room.getResources() == null) {
            throw new IllegalArgumentException("Resources list is required (can be empty)");
        }
    }
}
