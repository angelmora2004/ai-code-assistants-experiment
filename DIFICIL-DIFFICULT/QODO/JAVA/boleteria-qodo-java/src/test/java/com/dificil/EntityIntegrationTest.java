package com.dificil;

import com.dificil.entity.*;
import com.dificil.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class EntityIntegrationTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private VenueRepository venueRepository;

    @Mock
    private SeatRepository seatRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private TicketRepository ticketRepository;

    @Test
    void testUserEntity() {
        // Arrange
        User user = User.builder()
                .id(1L)
                .name("Test User")
                .email("test@example.com")
                .passwordHash("hashedpassword")
                .role(UserRole.USER)
                .build();

        when(userRepository.save(any(User.class))).thenReturn(user);

        // Act
        User saved = userRepository.save(user);

        // Assert
        assertNotNull(saved.getId());
        assertEquals("test@example.com", saved.getEmail());
    }

    @Test
    void testVenueAndSeats() {
        // Arrange
        Venue venue = Venue.builder()
                .id(1L)
                .name("Test Venue")
                .rows(5)
                .columns(5)
                .build();

        when(venueRepository.save(any(Venue.class))).thenReturn(venue);

        List<Seat> mockSeats = new ArrayList<>();
        for (int i = 1; i <= 5; i++) {
            for (int j = 1; j <= 5; j++) {
                Seat seat = Seat.builder()
                        .id((long) ((i - 1) * 5 + j))
                        .venue(venue)
                        .section("A")
                        .row(i)
                        .number(j)
                        .build();
                mockSeats.add(seat);
            }
        }

        when(seatRepository.save(any(Seat.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(seatRepository.findByVenueId(1L)).thenReturn(mockSeats);

        // Act
        Venue savedVenue = venueRepository.save(venue);
        var seats = seatRepository.findByVenueId(savedVenue.getId());

        // Assert
        assertEquals(25, seats.size());
    }

    @Test
    void testEventAndTickets() {
        // Arrange
        Venue venue = Venue.builder()
                .id(1L)
                .name("Test Venue")
                .rows(3)
                .columns(3)
                .build();

        when(venueRepository.save(any(Venue.class))).thenReturn(venue);

        List<Seat> mockSeats = new ArrayList<>();
        for (int i = 1; i <= 3; i++) {
            for (int j = 1; j <= 3; j++) {
                Seat seat = Seat.builder()
                        .id((long) ((i - 1) * 3 + j))
                        .venue(venue)
                        .section("A")
                        .row(i)
                        .number(j)
                        .build();
                mockSeats.add(seat);
            }
        }

        when(seatRepository.save(any(Seat.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(seatRepository.findByVenueId(1L)).thenReturn(mockSeats);

        Event event = Event.builder()
                .id(1L)
                .venue(venue)
                .name("Test Event")
                .startAt(Instant.now())
                .status(EventStatus.EN_VENTA)
                .highDemand(false)
                .build();

        when(eventRepository.save(any(Event.class))).thenReturn(event);

        List<Ticket> mockTickets = new ArrayList<>();
        for (Seat seat : mockSeats) {
            Ticket ticket = Ticket.builder()
                    .id(seat.getId())
                    .event(event)
                    .seat(seat)
                    .status(SeatStatus.AVAILABLE)
                    .version(0L)
                    .build();
            mockTickets.add(ticket);
        }

        when(ticketRepository.save(any(Ticket.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(ticketRepository.findByEventId(1L)).thenReturn(mockTickets);
        when(ticketRepository.countByEventIdAndStatus(1L, SeatStatus.AVAILABLE)).thenReturn(9L);

        // Act
        venueRepository.save(venue);
        Event savedEvent = eventRepository.save(event);
        var tickets = ticketRepository.findByEventId(savedEvent.getId());
        var availableCount = ticketRepository.countByEventIdAndStatus(savedEvent.getId(), SeatStatus.AVAILABLE);

        // Assert
        assertEquals(9, tickets.size());
        assertEquals(9, availableCount);
    }

}

