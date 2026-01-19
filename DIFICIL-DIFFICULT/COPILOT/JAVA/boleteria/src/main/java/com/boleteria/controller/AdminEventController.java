package com.boleteria.controller;

import com.boleteria.model.Event;
import com.boleteria.model.User;
import com.boleteria.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin/api/events")
@CrossOrigin(origins = "*")
@PreAuthorize("hasRole('ADMIN')")
public class AdminEventController {
    
    @Autowired
    private AdminService adminService;
    
    @GetMapping
    public ResponseEntity<?> getAllEvents(Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            List<Map<String, Object>> events = adminService.getAllEvents();
            return ResponseEntity.ok(events);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
    
    @PostMapping
    public ResponseEntity<?> createEvent(
            @Valid @RequestBody Map<String, Object> requestBody,
            Authentication authentication) {
        
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            // Extract event data
            @SuppressWarnings("unchecked")
            Map<String, Object> eventData = (Map<String, Object>) requestBody.get("event");
            @SuppressWarnings("unchecked")
            Map<String, Object> pricingData = (Map<String, Object>) requestBody.get("pricing");
            
            // Build event object
            Event event = new Event();
            event.setName((String) eventData.get("name"));
            event.setDescription((String) eventData.get("description"));
            event.setStartAt(java.time.Instant.parse((String) eventData.get("startAt")));
            
            if (eventData.get("endAt") != null) {
                event.setEndAt(java.time.Instant.parse((String) eventData.get("endAt")));
            }
            
            event.setHighDemand((Boolean) eventData.getOrDefault("highDemand", false));
            
            // Set venue
            com.boleteria.model.Venue venue = new com.boleteria.model.Venue();
            venue.setId(Long.valueOf(eventData.get("venueId").toString()));
            event.setVenue(venue);
            
            // Build pricing map
            Map<String, BigDecimal> pricingBySection = new HashMap<>();
            if (pricingData != null) {
                for (Map.Entry<String, Object> entry : pricingData.entrySet()) {
                    BigDecimal price = new BigDecimal(entry.getValue().toString());
                    pricingBySection.put(entry.getKey(), price);
                }
            }
            
            Event createdEvent = adminService.createEvent(event, pricingBySection);
            return ResponseEntity.ok(createdEvent);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    
    @PutMapping("/{eventId}")
    public ResponseEntity<?> updateEvent(
            @PathVariable Long eventId,
            @Valid @RequestBody Event event,
            Authentication authentication) {
        
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            Event updatedEvent = adminService.updateEvent(eventId, event);
            return ResponseEntity.ok(updatedEvent);
        } catch (RuntimeException e) {
            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
            } else {
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            }
        }
    }
    
    @DeleteMapping("/{eventId}")
    public ResponseEntity<?> deleteEvent(
            @PathVariable Long eventId,
            Authentication authentication) {
        
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            adminService.deleteEvent(eventId);
            return ResponseEntity.ok(Map.of("message", "Event deleted successfully"));
        } catch (RuntimeException e) {
            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
            } else if (e.getMessage().contains("Cannot delete")) {
                return ResponseEntity.status(422).body(Map.of("error", e.getMessage()));
            } else {
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            }
        }
    }
    
    @PostMapping("/{eventId}/sold-out")
    public ResponseEntity<?> markEventAsSoldOut(
            @PathVariable Long eventId,
            Authentication authentication) {
        
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            adminService.markEventAsSoldOut(eventId);
            return ResponseEntity.ok(Map.of("message", "Event marked as sold out"));
        } catch (RuntimeException e) {
            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
            } else {
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            }
        }
    }
    
    private boolean isAdmin(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        
        User user = (User) authentication.getPrincipal();
        return user.getRole() == User.Role.ADMIN;
    }
}