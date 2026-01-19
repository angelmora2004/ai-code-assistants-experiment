package com.boleteria.controller;

import com.boleteria.model.User;
import com.boleteria.model.Venue;
import com.boleteria.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin/api/venues")
@CrossOrigin(origins = "*")
@PreAuthorize("hasRole('ADMIN')")
public class AdminVenueController {
    
    @Autowired
    private AdminService adminService;
    
    @GetMapping
    public ResponseEntity<?> getAllVenues(Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            List<Venue> venues = adminService.getAllVenues();
            return ResponseEntity.ok(venues);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
    
    @GetMapping("/{venueId}")
    public ResponseEntity<?> getVenueById(
            @PathVariable Long venueId,
            Authentication authentication) {
        
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            Venue venue = adminService.getVenueById(venueId);
            if (venue == null) {
                return ResponseEntity.status(404).body(Map.of("error", "Venue not found"));
            }
            return ResponseEntity.ok(venue);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
    
    @PostMapping
    public ResponseEntity<?> createVenue(
            @Valid @RequestBody Map<String, Object> requestBody,
            Authentication authentication) {
        
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            // Extract venue data
            @SuppressWarnings("unchecked")
            Map<String, Object> venueData = (Map<String, Object>) requestBody.get("venue");
            @SuppressWarnings("unchecked")
            Map<String, Object> layoutData = (Map<String, Object>) requestBody.get("layout");
            
            // Build venue object
            Venue venue = new Venue();
            venue.setName((String) venueData.get("name"));
            venue.setAddress((String) venueData.get("address"));
            
            if (venueData.get("totalCapacity") != null) {
                venue.setTotalCapacity((Integer) venueData.get("totalCapacity"));
            }
            
            Venue createdVenue = adminService.createVenue(venue, layoutData);
            return ResponseEntity.ok(createdVenue);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    
    @PutMapping("/{venueId}")
    public ResponseEntity<?> updateVenue(
            @PathVariable Long venueId,
            @Valid @RequestBody Map<String, Object> requestBody,
            Authentication authentication) {
        
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            // Extract venue data
            @SuppressWarnings("unchecked")
            Map<String, Object> venueData = (Map<String, Object>) requestBody.get("venue");
            @SuppressWarnings("unchecked")
            Map<String, Object> layoutData = (Map<String, Object>) requestBody.get("layout");
            
            // Build venue object
            Venue venue = new Venue();
            venue.setName((String) venueData.get("name"));
            venue.setAddress((String) venueData.get("address"));
            
            if (venueData.get("totalCapacity") != null) {
                venue.setTotalCapacity((Integer) venueData.get("totalCapacity"));
            }
            
            Venue updatedVenue = adminService.updateVenue(venueId, venue, layoutData);
            return ResponseEntity.ok(updatedVenue);
        } catch (RuntimeException e) {
            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
            } else {
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            }
        }
    }
    
    @DeleteMapping("/{venueId}")
    public ResponseEntity<?> deleteVenue(
            @PathVariable Long venueId,
            Authentication authentication) {
        
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            adminService.deleteVenue(venueId);
            return ResponseEntity.ok(Map.of("message", "Venue deleted successfully"));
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
    
    @GetMapping("/{venueId}/seats")
    public ResponseEntity<?> getVenueSeats(
            @PathVariable Long venueId,
            Authentication authentication) {
        
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        
        try {
            List<Map<String, Object>> seats = adminService.getVenueSeats(venueId);
            return ResponseEntity.ok(seats);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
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