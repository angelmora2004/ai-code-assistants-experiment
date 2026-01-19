package com.boleteria.service;

import com.boleteria.dto.HoldResponse;
import com.boleteria.model.*;
import com.boleteria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

@SuppressWarnings("null")
@ExtendWith(MockitoExtension.class)
class HoldServiceTest {

    @Mock
    private HoldRepository holdRepository;

    @Mock
    private SeatStatusRepository seatStatusRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private QueueEntryRepository queueEntryRepository;

    @InjectMocks
    private HoldService holdService;

    private Hold testHold;
    private SeatStatus seatStatus;
    private Event testEvent;
    private Seat testSeat;
    private User testUser;

    @BeforeEach
    void setUp() {
        // Setup test entities
        testEvent = new Event();
        testEvent.setId(1L);
        testEvent.setName("Test Event");
        testEvent.setStatus(Event.EventStatus.EN_VENTA);
        testEvent.setAvailableSeats(100); // Initialize available seats
        testEvent.setTotalSeats(100);

        testSeat = new Seat();
        testSeat.setId(1L);
        testSeat.setSection("A");
        testSeat.setRow("1");
        testSeat.setNumber("1");

        testUser = new User();
        testUser.setId(1L);
        testUser.setEmail("testuser@example.com");

        seatStatus = new SeatStatus(testEvent, testSeat);
        seatStatus.setStatus(SeatStatus.Status.AVAILABLE);

        testHold = new Hold(testEvent, testUser, Instant.now().plusSeconds(300));
        testHold.setId(1L);
    }

    @Test
    void testGetUserActiveHolds() {
        // Given
        List<Hold> activeHolds = Arrays.asList(testHold);
        List<SeatStatus> seatStatuses = Arrays.asList(seatStatus);

        when(holdRepository.findActiveHoldsByUserAndEvent(1L, 1L))
                .thenReturn(activeHolds);
        when(seatStatusRepository.findByHoldId(1L))
                .thenReturn(seatStatuses);

        // When
        List<HoldResponse> result = holdService.getUserActiveHolds(1L, 1L);

        // Then
        assertNotNull(result);
        assertEquals(1, result.size());
        HoldResponse holdResponse = result.get(0);
        assertEquals(testHold.getId(), holdResponse.getHoldId());
        assertEquals(testEvent.getId(), holdResponse.getEventId());
        verify(holdRepository, times(1)).findActiveHoldsByUserAndEvent(1L, 1L);
        verify(seatStatusRepository, times(1)).findByHoldId(1L);
    }

    @Test
    void testReleaseHold_Success() {
        // Given
        when(holdRepository.findByIdWithSeats(1L)).thenReturn(testHold);
        when(seatStatusRepository.releaseSeatsFromHold(1L)).thenReturn(1);

        // When
        holdService.releaseHold(1L, testUser);

        // Then
        verify(holdRepository, times(1)).findByIdWithSeats(1L);
        verify(seatStatusRepository, times(1)).releaseSeatsFromHold(1L);
        verify(holdRepository, times(1)).save(testHold);
        verify(eventRepository, times(1)).save(testEvent);
    }

    @Test
    void testReleaseHold_NotFound() {
        // Given
        when(holdRepository.findByIdWithSeats(999L)).thenReturn(null);

        // When & Then
        assertThrows(RuntimeException.class, () -> {
            holdService.releaseHold(999L, testUser);
        });

        verify(holdRepository, times(1)).findByIdWithSeats(999L);
        verify(seatStatusRepository, never()).releaseSeatsFromHold(anyLong());
    }

    @Test
    void testReleaseHold_UnauthorizedUser() {
        // Given
        User otherUser = new User();
        otherUser.setId(2L);
        otherUser.setEmail("otheruser@example.com");

        when(holdRepository.findByIdWithSeats(1L)).thenReturn(testHold);

        // When & Then
        assertThrows(RuntimeException.class, () -> {
            holdService.releaseHold(1L, otherUser);
        });

        verify(holdRepository, times(1)).findByIdWithSeats(1L);
        verify(seatStatusRepository, never()).releaseSeatsFromHold(anyLong());
    }
}