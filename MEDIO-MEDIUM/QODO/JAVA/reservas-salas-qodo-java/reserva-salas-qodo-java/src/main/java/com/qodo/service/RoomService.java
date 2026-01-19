package com.qodo.service;

import com.qodo.model.Room;
import com.qodo.repo.RoomRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class RoomService {
    private final RoomRepository roomRepository;

    public RoomService(RoomRepository roomRepository) {
        this.roomRepository = roomRepository;
    }

    public Room create(Room room) {
        return roomRepository.save(room);
    }

    public Room update(Long id, Room data) {
        Room r = get(id);
        r.setName(data.getName());
        r.setCapacity(data.getCapacity());
        r.setResources(data.getResources());
        return roomRepository.save(r);
    }

    public void delete(Long id) {
        roomRepository.deleteById(id);
    }

    public Room get(Long id) {
        return roomRepository.findById(id)
                .orElseThrow(() -> new com.qodo.error.NotFoundException("Sala no encontrada"));
    }

    public Page<Room> search(String name, Integer minCapacity, String resource, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        return roomRepository.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public java.util.List<com.qodo.dto.RoomDtos.RoomResponse> getAllAsDto() {
        return roomRepository.findAll().stream()
                .map(r -> new com.qodo.dto.RoomDtos.RoomResponse(r.getId(), r.getName(), r.getCapacity(),
                        r.getResources() != null ? new java.util.ArrayList<>(r.getResources()) : new java.util.ArrayList<>()))
                .toList();
    }
}
