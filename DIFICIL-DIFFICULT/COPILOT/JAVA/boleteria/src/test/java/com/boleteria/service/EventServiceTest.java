package com.boleteria.service;

import com.boleteria.model.Event;
import com.boleteria.model.Venue;
import com.boleteria.repository.EventRepository;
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
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EventServiceTest {

    @Mock
    private EventRepository eventRepository;

    @InjectMocks
    private EventService eventService;

    private Event testEvent;
    private Venue testVenue;

    @BeforeEach
    void setUp() {
        // Setup test venue
        testVenue = new Venue();
        testVenue.setId(1L);
        testVenue.setName("Test Theater");

        // Setup test event
        testEvent = new Event();
        testEvent.setId(1L);
        testEvent.setName("Test Concert");
        testEvent.setVenue(testVenue);
        testEvent.setAvailableSeats(100);
        testEvent.setTotalSeats(100);
    }

    @Test
    void testGetAllEvents() {
        // Given
        List<Event> expectedEvents = Arrays.asList(testEvent);
        when(eventRepository.findUpcomingEvents(any(Instant.class)))
                .thenReturn(expectedEvents);

        // When
        List<Event> result = eventService.getAllEvents();

        // Then
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(testEvent.getId(), result.get(0).getId());
        verify(eventRepository, times(1)).findUpcomingEvents(any(Instant.class));
    }

    @Test
    void testGetEventById_Success() {
        // Given
        when(eventRepository.findByIdWithVenue(1L))
                .thenReturn(testEvent);

        // When
        Event result = eventService.getEventById(1L);

        // Then
        assertNotNull(result);
        assertEquals(testEvent.getId(), result.getId());
        assertEquals(testEvent.getName(), result.getName());
        verify(eventRepository, times(1)).findByIdWithVenue(1L);
    }

    @Test
    void testGetEventById_NotFound() {
        // Given
        when(eventRepository.findByIdWithVenue(999L))
                .thenReturn(null);

        // When
        Event result = eventService.getEventById(999L);

        // Then
        assertNull(result);
        verify(eventRepository, times(1)).findByIdWithVenue(999L);
    }

    @Test
    void testSubscribeToEventStream() {
        // Given
        Long eventId = 1L;

        // When
        var emitter = eventService.subscribeToEventStream(eventId);

        // Then
        assertNotNull(emitter);
        // Verify emitter is created with proper timeout
        assertEquals(Long.MAX_VALUE, emitter.getTimeout());
    }
}