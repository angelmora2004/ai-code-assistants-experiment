package com.dificil;

import com.dificil.dto.CreateHoldRequest;
import com.dificil.dto.HoldResponse;
import com.dificil.entity.*;
import com.dificil.repository.*;
import com.dificil.service.HoldService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HoldServiceTest {

    @Mock
    private HoldRepository holdRepository;

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SeatRepository seatRepository;

    @InjectMocks
    private HoldService holdService;

    private Event testEvent;
    private User testUser;
    private Venue testVenue;

    @BeforeEach
    void setUp() {
        testVenue = Venue.builder()
                .id(1L)
                .name("Test Venue")
                .rows(10)
                .columns(10)
                .build();

        testEvent = Event.builder()
                .id(1L)
                .venue(testVenue)
                .name("Test Event")
                .startAt(Instant.now().plus(7, ChronoUnit.DAYS))
                .status(EventStatus.EN_VENTA)
                .highDemand(false)
                .build();

        testUser = User.builder()
                .id(1L)
                .name("Test User")
                .email("test@example.com")
                .role(UserRole.USER)
                .build();
    }

    @Test
    void testCreateHold_Success() {
        // Arrange
        List<Long> seatIds = Arrays.asList(1L, 2L, 3L);
        List<Ticket> tickets = createMockTickets(seatIds);

        when(eventRepository.findById(1L)).thenReturn(Optional.of(testEvent));
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        when(holdRepository.findByEventIdAndUserId(1L, 1L)).thenReturn(new ArrayList<>());

        for (int i = 0; i < seatIds.size(); i++) {
            when(ticketRepository.findByEventIdAndSeatId(1L, seatIds.get(i)))
                    .thenReturn(tickets.get(i));
        }

        when(holdRepository.save(any(Hold.class))).thenAnswer(invocation -> {
            Hold hold = invocation.getArgument(0);
            hold.setId(1L);
            return hold;
        });

        // Act
        CreateHoldRequest request = new CreateHoldRequest();
        request.setSeatIds(seatIds);
        HoldResponse response = holdService.createHold(1L, 1L, request);

        // Assert
        assertNotNull(response);
        assertEquals(1L, response.getHoldId());
        assertEquals(3, response.getSeats().size());
        assertTrue(response.getExpiresAt().isAfter(Instant.now()));
    }

    @Test
    void testCreateHold_ExceedsMaxSeats() {
        // Arrange
        List<Long> seatIds = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            seatIds.add((long) (i + 1));
        }

        when(eventRepository.findById(1L)).thenReturn(Optional.of(testEvent));
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));

        // Act & Assert
        CreateHoldRequest request = new CreateHoldRequest();
        request.setSeatIds(seatIds);
        assertThrows(IllegalArgumentException.class, () -> holdService.createHold(1L, 1L, request));
    }

    @Test
    void testReleaseHold_Success() {
        // Arrange
        Hold hold = Hold.builder()
                .id(1L)
                .event(testEvent)
                .user(testUser)
                .expiresAt(Instant.now().plus(8, ChronoUnit.MINUTES))
                .build();

        Ticket ticket = Ticket.builder()
                .id(1L)
                .event(testEvent)
                .status(SeatStatus.HELD)
                .hold(hold)
                .version(0L)
                .build();

        when(holdRepository.findById(1L)).thenReturn(Optional.of(hold));
        when(ticketRepository.findByEventIdAndStatus(1L, SeatStatus.HELD))
                .thenReturn(Collections.singletonList(ticket));

        // Act
        holdService.releaseHold(1L);

        // Assert
        assertEquals(SeatStatus.AVAILABLE, ticket.getStatus());
        assertNull(ticket.getHold());
        verify(holdRepository, times(1)).deleteById(1L);
    }

    private List<Ticket> createMockTickets(List<Long> seatIds) {
        List<Ticket> tickets = new ArrayList<>();
        for (Long seatId : seatIds) {
            Seat seat = Seat.builder()
                    .id(seatId)
                    .venue(testVenue)
                    .section("A")
                    .row(1)
                    .number(seatId.intValue())
                    .build();

            Ticket ticket = Ticket.builder()
                    .id(seatId)
                    .event(testEvent)
                    .seat(seat)
                    .status(SeatStatus.AVAILABLE)
                    .version(0L)
                    .build();
            tickets.add(ticket);
        }
        return tickets;
    }

}
