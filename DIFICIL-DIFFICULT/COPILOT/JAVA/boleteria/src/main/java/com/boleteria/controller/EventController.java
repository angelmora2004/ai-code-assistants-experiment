package com.boleteria.controller;

import com.boleteria.service.EventService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/events")
@CrossOrigin(origins = "*")
public class EventController {

    @Autowired
    private EventService eventService;

    @GetMapping
    public ResponseEntity<?> getAllEvents() {
        try {
            List<Map<String, Object>> events = eventService.getAllEventsWithDetails();
            return ResponseEntity.ok(events);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }

    @GetMapping("/{eventId}")
    public ResponseEntity<?> getEventById(@PathVariable Long eventId) {
        try {
            Map<String, Object> event = eventService.getEventByIdWithDetails(eventId);
            if (event == null) {
                Map<String, String> error = new HashMap<>();
                error.put("error", "Event not found");
                return ResponseEntity.status(404).body(error);
            }
            return ResponseEntity.ok(event);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }

    @GetMapping("/{eventId}/seats")
    public ResponseEntity<?> getEventSeats(@PathVariable Long eventId) {
        try {
            Map<String, Object> eventWithSeats = eventService.getEventWithSeats(eventId);
            return ResponseEntity.ok(eventWithSeats);
        } catch (RuntimeException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.status(404).body(error);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }

    @GetMapping(value = "/{eventId}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter getEventStream(@PathVariable Long eventId) {
        return eventService.subscribeToEventStream(eventId);
    }
}