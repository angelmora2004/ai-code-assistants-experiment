package com.dificil.service;

import com.dificil.entity.*;
import com.dificil.repository.*;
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
class EventServiceTest {

    @Mock
    private EventRepository eventRepository;

    @Mock
    private TicketRepository ticketRepository;

    @InjectMocks
    private EventService eventService;

    private Event testEvent;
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
    }

    @Test
    void testGetAllEvents() {
        List<Event> events = Arrays.asList(testEvent);
        when(eventRepository.findAll()).thenReturn(events);

        var result = eventService.getAllEvents();

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Test Event", result.get(0).getName());
    }

    @Test
    void testGetEventById() {
        when(eventRepository.findById(1L)).thenReturn(Optional.of(testEvent));
        when(ticketRepository.findByEventId(1L)).thenReturn(new ArrayList<>());

        var result = eventService.getEventById(1L);

        assertNotNull(result);
        assertEquals(1L, result.getEventId());
        assertEquals("Test Event", result.getName());
    }

}
