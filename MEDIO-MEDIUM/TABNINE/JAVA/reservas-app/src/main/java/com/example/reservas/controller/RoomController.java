
package com.example.reservas.controller;

import com.example.reservas.dto.RoomDto;
import com.example.reservas.model.Room;
import com.example.reservas.service.RoomService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @GetMapping
    public List<RoomDto> getAllRooms() {
        return roomService.getAllRooms().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<RoomDto> getRoomById(@PathVariable Long id) {
        Room room = roomService.getRoomById(id);
        return ResponseEntity.ok(convertToDto(room));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public RoomDto createRoom(@RequestBody RoomDto roomDto) {
        Room room = convertToEntity(roomDto);
        Room createdRoom = roomService.createRoom(room);
        return convertToDto(createdRoom);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<RoomDto> updateRoom(@PathVariable Long id, @RequestBody RoomDto roomDto) {
        Room roomDetails = convertToEntity(roomDto);
        Room updatedRoom = roomService.updateRoom(id, roomDetails);
        return ResponseEntity.ok(convertToDto(updatedRoom));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Void> deleteRoom(@PathVariable Long id) {
        roomService.deleteRoom(id);
        return ResponseEntity.noContent().build();
    }

    private RoomDto convertToDto(Room room) {
        return new RoomDto(room.getId(), room.getName(), room.getCapacity(), room.getResources());
    }

    private Room convertToEntity(RoomDto roomDto) {
        Room room = new Room();
        // Note: ID is not set from DTO
        room.setName(roomDto.name());
        room.setCapacity(roomDto.capacity());
        room.setResources(roomDto.resources());
        return room;
    }
}
