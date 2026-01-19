
package com.boleteria.service;

import com.boleteria.entity.Event;
import com.boleteria.entity.Hold;
import com.boleteria.entity.SeatStatus;
import com.boleteria.entity.User;
import com.boleteria.exception.ConflictException;
import com.boleteria.exception.NotFoundException;
import com.boleteria.repository.EventRepository;
import com.boleteria.repository.HoldRepository;
import com.boleteria.repository.SeatStatusRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HoldServiceTest {

    @Mock
    private HoldRepository holdRepository;

    @Mock
    private SeatStatusRepository seatStatusRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private SseService sseService;

    @InjectMocks
    private HoldService holdService;

    private User testUser;
    private Event testEvent;
    private UUID eventId;
    private List<UUID> seatIds;

    @BeforeEach
    void setUp() {
        // Inyectar el valor de 'holdTtlMinutes' manualmente, ya que @Value no funciona en tests unitarios puros.
        ReflectionTestUtils.setField(holdService, "holdTtlMinutes", 10L);

        testUser = new User();
        testUser.setId(UUID.randomUUID());

        eventId = UUID.randomUUID();
        testEvent = new Event();
        testEvent.setId(eventId);

        seatIds = List.of(UUID.randomUUID(), UUID.randomUUID());
    }

    @Test
    void createHold_Success() {
        // Arrange
        List<SeatStatus> availableSeats = seatIds.stream()
                .map(id -> {
                    SeatStatus ss = new SeatStatus();
                    ss.setSeatId(id);
                    ss.setStatus(SeatStatus.SeatStatusValue.AVAILABLE);
                    return ss;
                })
                .collect(Collectors.toList());

        when(eventRepository.findById(eventId)).thenReturn(Optional.of(testEvent));
        when(seatStatusRepository.countByUserAndEventAndStatus(testUser.getId(), eventId, SeatStatus.SeatStatusValue.HELD)).thenReturn(0L);
        when(seatStatusRepository.findAvailableSeatsForUpdate(eventId, seatIds)).thenReturn(availableSeats);
        when(holdRepository.save(any(Hold.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        Hold result = holdService.createHold(eventId, seatIds, testUser);

        // Assert
        assertNotNull(result);
        assertEquals(eventId, result.getEventId());
        assertEquals(testUser.getId(), result.getUserId());
        assertTrue(result.getExpiresAt().isAfter(Instant.now()));

        // Verify interactions
        verify(holdRepository, times(1)).save(any(Hold.class));
        verify(seatStatusRepository, times(seatIds.size())).save(any(SeatStatus.class));
        verify(sseService, times(1)).emitSeatHeld(eventId, seatIds);
    }

    @Test
    void createHold_EventNotFound_ThrowsNotFoundException() {
        // Arrange
        when(eventRepository.findById(eventId)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(NotFoundException.class, () -> {
            holdService.createHold(eventId, seatIds, testUser);
        });
    }

    @Test
    void createHold_TooManySeats_ThrowsConflictException() {
        // Arrange
        List<UUID> tooManySeatIds = List.of(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID());
        when(eventRepository.findById(eventId)).thenReturn(Optional.of(testEvent));

        // Act & Assert
        ConflictException exception = assertThrows(ConflictException.class, () -> {
            holdService.createHold(eventId, tooManySeatIds, testUser);
        });
        assertEquals("Cannot hold more than 6 seats at a time.", exception.getMessage());
    }

    @Test
    void createHold_UserExceedsTotalLimit_ThrowsConflictException() {
        // Arrange
        when(eventRepository.findById(eventId)).thenReturn(Optional.of(testEvent));
        when(seatStatusRepository.countByUserAndEventAndStatus(testUser.getId(), eventId, SeatStatus.SeatStatusValue.HELD)).thenReturn(7L); // User already holds 7

        // Act & Assert
        ConflictException exception = assertThrows(ConflictException.class, () -> {
            holdService.createHold(eventId, seatIds, testUser); // Tries to hold 2 more
        });
        assertEquals("Cannot hold more than 8 seats in total for this event.", exception.getMessage());
    }

    @Test
    void createHold_SomeSeatsNotAvailable_ThrowsConflictException() {
        // Arrange
        List<SeatStatus> oneAvailableSeat = List.of(new SeatStatus()); // Only one seat is returned
        when(eventRepository.findById(eventId)).thenReturn(Optional.of(testEvent));
        when(seatStatusRepository.countByUserAndEventAndStatus(any(), any(), any())).thenReturn(0L);
        when(seatStatusRepository.findAvailableSeatsForUpdate(eventId, seatIds)).thenReturn(oneAvailableSeat);

        // Act & Assert
        assertThrows(ConflictException.class, () -> {
            holdService.createHold(eventId, seatIds, testUser);
        });
    }

    @Test
    void releaseHold_Success() {
        // Arrange
        UUID holdId = UUID.randomUUID();
        Hold hold = Hold.builder().id(holdId).eventId(eventId).build();
        List<SeatStatus> heldSeats = seatIds.stream()
                .map(id -> {
                    SeatStatus ss = new SeatStatus();
                    ss.setSeatId(id);
                    ss.setStatus(SeatStatus.SeatStatusValue.HELD);
                    ss.setHoldId(holdId);
                    return ss;
                })
                .collect(Collectors.toList());

        when(holdRepository.findById(holdId)).thenReturn(Optional.of(hold));
        when(seatStatusRepository.findByHoldId(holdId)).thenReturn(heldSeats);

        // Act
        holdService.releaseHold(holdId);

        // Assert
        verify(seatStatusRepository, times(heldSeats.size())).save(any(SeatStatus.class));
        verify(holdRepository, times(1)).deleteById(holdId);
        verify(sseService, times(1)).emitSeatReleased(eventId, seatIds);

        // Check that the status was correctly updated before saving
        for (SeatStatus ss : heldSeats) {
            assertEquals(SeatStatus.SeatStatusValue.AVAILABLE, ss.getStatus());
            assertNull(ss.getHoldId());
        }
    }

    @Test
    void releaseHold_HoldNotFound_ThrowsNotFoundException() {
        // Arrange
        UUID holdId = UUID.randomUUID();
        when(holdRepository.findById(holdId)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(NotFoundException.class, () -> {
            holdService.releaseHold(holdId);
        });
    }

    @Test
    void releaseHold_ExpiredHold_ThrowsConflictException() {
        // Arrange
        UUID holdId = UUID.randomUUID();
        Hold hold = Hold.builder()
                .id(holdId)
                .eventId(eventId)
                .expiresAt(Instant.now().minus(1, ChronoUnit.MINUTES)) // Expired
                .build();

        when(holdRepository.findById(holdId)).thenReturn(Optional.of(hold));

        // Act & Assert
        ConflictException exception = assertThrows(ConflictException.class, () -> {
            holdService.releaseHold(holdId);
        });
        assertEquals("Cannot release an expired hold.", exception.getMessage());
    }
}
