package com.copilot_medio.service;

import com.copilot_medio.model.Room;
import com.copilot_medio.repository.RoomRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RoomServiceTest {

    @Mock
    private RoomRepository roomRepository;

    private RoomService roomService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        roomService = new RoomService(roomRepository);
    }

    @Test
    void testCreateRoom_Success() {
        // Given
        Room room = new Room(null, "Conference Room A", 20, List.of("Projector", "WiFi"));
        when(roomRepository.save(any(Room.class))).thenAnswer(invocation -> {
            Room r = invocation.getArgument(0);
            r.setId(1L);
            return r;
        });

        // When
        Room result = roomService.createRoom(room);

        // Then
        assertNotNull(result);
        assertNotNull(result.getId());
        assertEquals("Conference Room A", result.getName());
        assertEquals(20, result.getCapacity());
        verify(roomRepository, times(1)).save(any(Room.class));
    }

    @Test
    void testCreateRoom_InvalidData_ThrowsException() {
        // Given
        Room room = new Room(null, "", 20, new ArrayList<>());

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            roomService.createRoom(room);
        });
    }

    @Test
    void testUpdateRoom_Success() {
        // Given
        Long roomId = 1L;
        Room existingRoom = new Room(roomId, "Old Name", 10, new ArrayList<>());
        Room updatedRoom = new Room(null, "New Name", 20, List.of("WiFi"));

        when(roomRepository.findById(roomId)).thenReturn(Optional.of(existingRoom));
        when(roomRepository.save(any(Room.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When
        Room result = roomService.updateRoom(roomId, updatedRoom);

        // Then
        assertEquals(roomId, result.getId());
        assertEquals("New Name", result.getName());
        assertEquals(20, result.getCapacity());
        verify(roomRepository, times(1)).save(any(Room.class));
    }

    @Test
    void testUpdateRoom_RoomNotFound_ThrowsException() {
        // Given
        Long roomId = 999L;
        Room updatedRoom = new Room(null, "New Name", 20, List.of("WiFi"));
        when(roomRepository.findById(roomId)).thenReturn(Optional.empty());

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            roomService.updateRoom(roomId, updatedRoom);
        });
    }

    @Test
    void testDeleteRoom_Success() {
        // Given
        Long roomId = 1L;
        Room room = new Room(roomId, "Test Room", 10, new ArrayList<>());
        when(roomRepository.findById(roomId)).thenReturn(Optional.of(room));

        // When
        roomService.deleteRoom(roomId);

        // Then
        verify(roomRepository, times(1)).delete(roomId);
    }

    @Test
    void testDeleteRoom_RoomNotFound_ThrowsException() {
        // Given
        Long roomId = 999L;
        when(roomRepository.findById(roomId)).thenReturn(Optional.empty());

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            roomService.deleteRoom(roomId);
        });
    }
}
