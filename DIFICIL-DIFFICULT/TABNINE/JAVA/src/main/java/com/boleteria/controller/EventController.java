
package com.boleteria.controller;

import com.boleteria.dto.EventDetailDto;
import com.boleteria.dto.EventSummaryDto;
import com.boleteria.entity.Event;
import com.boleteria.service.EventService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class EventController {

    private final EventService eventService;

    @GetMapping
    public ResponseEntity<List<EventSummaryDto>> getAllEvents() {
        List<EventSummaryDto> events = eventService.findAllEvents();
        return ResponseEntity.ok(events);
    }

    @GetMapping("/{id}")
    public ResponseEntity<EventDetailDto> getEventById(@PathVariable UUID id) {
        EventDetailDto eventDetail = eventService.findEventDetailsById(id);
        return ResponseEntity.ok(eventDetail);
    }

    @PostMapping
    public ResponseEntity<EventSummaryDto> createEvent(@RequestBody Map<String, Object> request) {
        log.info("POST /api/events called");
        log.debug("Authentication: {}", SecurityContextHolder.getContext().getAuthentication());
        log.debug("Request body: {}", request);

        String name = (String) request.get("name");
        String location = (String) request.get("location");
        String description = (String) request.get("description");
        String dateStr = (String) request.get("date");

        if (name == null || location == null || description == null || dateStr == null) {
            log.warn("Missing required fields");
            return ResponseEntity.badRequest().build();
        }

        // Parse ISO 8601 datetime with timezone (e.g., 2026-01-08T19:00:00.000Z)
        LocalDateTime date;
        try {
            date = LocalDateTime.parse(dateStr.replace("Z", ""));
        } catch (Exception e) {
            log.error("Error parsing date: {}", dateStr, e);
            return ResponseEntity.badRequest().build();
        }

        log.debug("Creating event: name={}, location={}, description={}, date={}", name, location, description, date);
        Event event = eventService.createEvent(name, description, location, date);
        EventSummaryDto dto = EventSummaryDto.fromEntity(event);

        return new ResponseEntity<>(dto, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<EventSummaryDto> updateEvent(@PathVariable UUID id, @RequestBody Map<String, Object> request) {
        log.info("PUT /api/events/{} called", id);
        log.debug("Request body: {}", request);

        String name = (String) request.get("name");
        String location = (String) request.get("location");
        String description = (String) request.get("description");
        String dateStr = (String) request.get("date");

        if (name == null || location == null || description == null || dateStr == null) {
            log.warn("Missing required fields");
            return ResponseEntity.badRequest().build();
        }

        // Parse ISO 8601 datetime with timezone
        LocalDateTime date;
        try {
            date = LocalDateTime.parse(dateStr.replace("Z", ""));
        } catch (Exception e) {
            log.error("Error parsing date: {}", dateStr, e);
            return ResponseEntity.badRequest().build();
        }

        try {
            Event event = eventService.updateEvent(id, name, description, location, date);
            EventSummaryDto dto = EventSummaryDto.fromEntity(event);
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            log.error("Error updating event: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(@PathVariable UUID id) {
        log.info("DELETE /api/events/{} called", id);

        try {
            eventService.deleteEvent(id);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            log.error("Error deleting event: {}", e.getMessage());
            return ResponseEntity.notFound().build();
        }
    }
}
