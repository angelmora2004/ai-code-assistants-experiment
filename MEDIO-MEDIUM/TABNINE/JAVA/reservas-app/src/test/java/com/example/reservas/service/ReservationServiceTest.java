package com.example.reservas.service;

import com.example.reservas.exception.ReservationConflictException;
import com.example.reservas.exception.ResourceNotFoundException;
import com.example.reservas.model.*;
import com.example.reservas.repository.ReservationRepository;
import com.example.reservas.repository.RoomRepository;
import com.example.reservas.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReservationServiceTest {

    @Mock
    private ReservationRepository reservationRepository;

    @Mock
    private RoomRepository roomRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ReservationService reservationService;

    private User testUser;
    private Room testRoom;
    private Reservation existingReservation;

    @BeforeEach
    void setUp() {
        testUser = new User();
        testUser.setId(1L);
        testUser.setName("Test User");
        testUser.setEmail("test@example.com");
        testUser.setPasswordHash("password");
        // Assuming Role enum is not public, we cannot set it directly from another package.
        // We will proceed assuming the role is not critical for these specific tests,
        // or that it would be set via a mechanism not requiring direct Role enum access.

        testRoom = new Room();
        testRoom.setId(1L);
        testRoom.setName("Test Room");
        testRoom.setCapacity(10);

        existingReservation = new Reservation();
        existingReservation.setId(1L);
        existingReservation.setRoom(testRoom);
        existingReservation.setUser(testUser);
        existingReservation.setStartTime(Instant.now());
        existingReservation.setEndTime(Instant.now().plus(1, java.time.temporal.ChronoUnit.HOURS));
        existingReservation.setStatus(ReservationStatus.CONFIRMED);
    }

    @Test
    void createReservation_Success() {
        // Given
        Instant startTime = Instant.now().plus(1, java.time.temporal.ChronoUnit.DAYS);
        Instant endTime = startTime.plus(1, java.time.temporal.ChronoUnit.HOURS);

        when(userRepository.findById(testUser.getId())).thenReturn(Optional.of(testUser));
        when(roomRepository.findById(testRoom.getId())).thenReturn(Optional.of(testRoom));
        when(reservationRepository.findOverlappingReservations(testRoom.getId(), startTime, endTime))
                .thenReturn(java.util.Collections.emptyList());
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(invocation -> {
            Reservation res = invocation.getArgument(0);
            res.setId(2L); // Simulate saving and getting an ID
            return res;
        });

        // When
        Reservation newReservation = reservationService.createReservation(testUser.getId(), testRoom.getId(), startTime, endTime);

        // Then
        assertNotNull(newReservation);
        assertEquals(testRoom.getId(), newReservation.getRoom().getId());
        assertEquals(testUser.getId(), newReservation.getUser().getId());
        assertEquals(startTime, newReservation.getStartTime());
        assertEquals(endTime, newReservation.getEndTime());
        assertEquals(ReservationStatus.CONFIRMED, newReservation.getStatus());

        verify(reservationRepository, times(1)).save(any(Reservation.class));
    }

    @Test
    void createReservation_FailsWhenRoomNotFound() {
        // Given
        Long nonExistentRoomId = 99L;
        Instant startTime = Instant.now();
        Instant endTime = startTime.plus(1, java.time.temporal.ChronoUnit.HOURS);

        when(userRepository.findById(testUser.getId())).thenReturn(Optional.of(testUser));
        when(roomRepository.findById(nonExistentRoomId)).thenReturn(Optional.empty());

        // When & Then
        assertThrows(ResourceNotFoundException.class, () -> {
            reservationService.createReservation(testUser.getId(), nonExistentRoomId, startTime, endTime);
        });
    }

    @Test
    void createReservation_FailsWhenUserNotFound() {
        // Given
        Long nonExistentUserId = 99L;
        Instant startTime = Instant.now();
        Instant endTime = startTime.plus(1, java.time.temporal.ChronoUnit.HOURS);
        when(userRepository.findById(nonExistentUserId)).thenReturn(Optional.empty());

        // When & Then
        assertThrows(ResourceNotFoundException.class, () -> {
            reservationService.createReservation(nonExistentUserId, testRoom.getId(), startTime, endTime);
        });
    }

    @Test
    void createReservation_FailsWhenSlotIsAlreadyBooked() {
        // Given
        Instant startTime = Instant.now();
        Instant endTime = startTime.plus(1, java.time.temporal.ChronoUnit.HOURS);

        when(userRepository.findById(testUser.getId())).thenReturn(Optional.of(testUser));
        when(roomRepository.findById(testRoom.getId())).thenReturn(Optional.of(testRoom));
        when(reservationRepository.findOverlappingReservations(testRoom.getId(), startTime, endTime))
                .thenReturn(java.util.List.of(new Reservation())); // Return a non-empty list

        // When & Then
        assertThrows(ReservationConflictException.class, () -> {
            reservationService.createReservation(testUser.getId(), testRoom.getId(), startTime, endTime);
        });

        verify(reservationRepository, never()).save(any(Reservation.class));
    }
}
