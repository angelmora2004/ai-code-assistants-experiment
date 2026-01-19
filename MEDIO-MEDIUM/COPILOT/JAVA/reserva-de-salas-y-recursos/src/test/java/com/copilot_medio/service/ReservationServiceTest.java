package com.copilot_medio.service;

import com.copilot_medio.dto.CreateReservationRequest;
import com.copilot_medio.model.Reservation;
import com.copilot_medio.model.Room;
import com.copilot_medio.repository.ReservationRepository;
import com.copilot_medio.repository.RoomRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ReservationServiceTest {

    @Mock
    private ReservationRepository reservationRepository;

    @Mock
    private RoomRepository roomRepository;

    private ReservationService reservationService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        reservationService = new ReservationService(reservationRepository, roomRepository);
    }

    @Test
    void testCreateReservation_Success() {
        // Given
        Long roomId = 1L;
        Long userId = 1L;
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Instant start = today.atTime(10, 0).toInstant(ZoneOffset.UTC);
        Instant end = today.atTime(11, 0).toInstant(ZoneOffset.UTC);

        CreateReservationRequest request = new CreateReservationRequest(roomId, start, end);
        Room room = new Room(roomId, "Test Room", 10, new ArrayList<>());

        when(roomRepository.findById(roomId)).thenReturn(Optional.of(room));
        when(reservationRepository.findOverlapping(anyLong(), any(), any())).thenReturn(new ArrayList<>());
        when(reservationRepository.countActiveReservationsByUser(userId)).thenReturn(0);
        when(reservationRepository.getTotalHoursReservedByUserOnDate(userId, today)).thenReturn(0L);
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(i -> {
            Reservation res = i.getArgument(0);
            res.setId(1L);
            return res;
        });

        // When
        Reservation result = reservationService.createReservation(request, userId);

        // Then
        assertNotNull(result);
        assertEquals(roomId, result.getRoomId());
        assertEquals(userId, result.getUserId());
        assertEquals(Reservation.Status.CONFIRMED, result.getStatus());
        verify(reservationRepository, times(1)).save(any(Reservation.class));
    }

    @Test
    void testCreateReservation_Overlap_ThrowsConflictException() {
        // Given
        Long roomId = 1L;
        Long userId = 1L;
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Instant start = today.atTime(10, 0).toInstant(ZoneOffset.UTC);
        Instant end = today.atTime(11, 0).toInstant(ZoneOffset.UTC);

        CreateReservationRequest request = new CreateReservationRequest(roomId, start, end);
        Room room = new Room(roomId, "Test Room", 10, new ArrayList<>());

        List<Reservation> overlapping = List.of(
                new Reservation(2L, roomId, 2L, start, end, Reservation.Status.CONFIRMED, Instant.now())
        );

        when(roomRepository.findById(roomId)).thenReturn(Optional.of(room));
        when(reservationRepository.findOverlapping(anyLong(), any(), any())).thenReturn(overlapping);

        // When & Then
        assertThrows(ReservationService.ConflictException.class, () -> {
            reservationService.createReservation(request, userId);
        });
        verify(reservationRepository, never()).save(any(Reservation.class));
    }

    @Test
    void testCreateReservation_OutsideAllowedHours_ThrowsException() {
        // Given
        Long roomId = 1L;
        Long userId = 1L;
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Instant start = today.atTime(7, 0).toInstant(ZoneOffset.UTC); // Before 8:00
        Instant end = today.atTime(8, 0).toInstant(ZoneOffset.UTC);

        CreateReservationRequest request = new CreateReservationRequest(roomId, start, end);
        Room room = new Room(roomId, "Test Room", 10, new ArrayList<>());

        when(roomRepository.findById(roomId)).thenReturn(Optional.of(room));

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            reservationService.createReservation(request, userId);
        });
    }

    @Test
    void testCreateReservation_ExceedsMaxActiveReservations_ThrowsException() {
        // Given
        Long roomId = 1L;
        Long userId = 1L;
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Instant start = today.atTime(10, 0).toInstant(ZoneOffset.UTC);
        Instant end = today.atTime(11, 0).toInstant(ZoneOffset.UTC);

        CreateReservationRequest request = new CreateReservationRequest(roomId, start, end);
        Room room = new Room(roomId, "Test Room", 10, new ArrayList<>());

        when(roomRepository.findById(roomId)).thenReturn(Optional.of(room));
        when(reservationRepository.findOverlapping(anyLong(), any(), any())).thenReturn(new ArrayList<>());
        when(reservationRepository.countActiveReservationsByUser(userId)).thenReturn(2); // Max reached

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            reservationService.createReservation(request, userId);
        });
    }

    @Test
    void testCreateReservation_ExceedsMaxHoursPerDay_ThrowsException() {
        // Given
        Long roomId = 1L;
        Long userId = 1L;
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Instant start = today.atTime(10, 0).toInstant(ZoneOffset.UTC);
        Instant end = today.atTime(12, 0).toInstant(ZoneOffset.UTC); // 2 hours

        CreateReservationRequest request = new CreateReservationRequest(roomId, start, end);
        Room room = new Room(roomId, "Test Room", 10, new ArrayList<>());

        when(roomRepository.findById(roomId)).thenReturn(Optional.of(room));
        when(reservationRepository.findOverlapping(anyLong(), any(), any())).thenReturn(new ArrayList<>());
        when(reservationRepository.countActiveReservationsByUser(userId)).thenReturn(1);
        when(reservationRepository.getTotalHoursReservedByUserOnDate(userId, today)).thenReturn(2L); // Already 2 hours

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            reservationService.createReservation(request, userId);
        });
    }

    @Test
    void testCancelReservation_Success() {
        // Given
        Long reservationId = 1L;
        Long userId = 1L;
        Instant start = Instant.now().plusSeconds(3600); // 1 hour from now
        Reservation reservation = new Reservation(reservationId, 1L, userId, start,
                start.plusSeconds(3600), Reservation.Status.CONFIRMED, Instant.now());

        when(reservationRepository.findById(reservationId)).thenReturn(Optional.of(reservation));
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(i -> i.getArgument(0));

        // When
        Reservation result = reservationService.cancelReservation(reservationId, userId);

        // Then
        assertEquals(Reservation.Status.CANCELLED, result.getStatus());
        verify(reservationRepository, times(1)).save(any(Reservation.class));
    }

    @Test
    void testCancelReservation_TooLate_ThrowsException() {
        // Given
        Long reservationId = 1L;
        Long userId = 1L;
        Instant start = Instant.now().plusSeconds(1200); // 20 minutes from now (less than 30)
        Reservation reservation = new Reservation(reservationId, 1L, userId, start,
                start.plusSeconds(3600), Reservation.Status.CONFIRMED, Instant.now());

        when(reservationRepository.findById(reservationId)).thenReturn(Optional.of(reservation));

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            reservationService.cancelReservation(reservationId, userId);
        });
    }

    @Test
    void testCancelReservation_NotOwner_ThrowsForbiddenException() {
        // Given
        Long reservationId = 1L;
        Long userId = 1L;
        Long differentUserId = 2L;
        Instant start = Instant.now().plusSeconds(3600);
        Reservation reservation = new Reservation(reservationId, 1L, differentUserId, start,
                start.plusSeconds(3600), Reservation.Status.CONFIRMED, Instant.now());

        when(reservationRepository.findById(reservationId)).thenReturn(Optional.of(reservation));

        // When & Then
        assertThrows(ReservationService.ForbiddenException.class, () -> {
            reservationService.cancelReservation(reservationId, userId);
        });
    }
}
