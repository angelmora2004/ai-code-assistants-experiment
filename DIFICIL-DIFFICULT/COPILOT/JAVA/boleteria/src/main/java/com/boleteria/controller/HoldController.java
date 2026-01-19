package com.boleteria.controller;

import com.boleteria.dto.CreateHoldRequest;
import com.boleteria.dto.HoldResponse;
import com.boleteria.model.User;
import com.boleteria.service.HoldService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin(origins = "*")
public class HoldController {

    @Autowired
    private HoldService holdService;

    @PostMapping("/events/{eventId}/holds")
    public ResponseEntity<?> createHold(
            @PathVariable Long eventId,
            @Valid @RequestBody CreateHoldRequest request,
            @RequestHeader(value = "X-Queue-Token", required = false) String queueToken,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Authentication required");
            return ResponseEntity.status(401).body(error);
        }

        try {
            User user = (User) authentication.getPrincipal();
            HoldResponse hold = holdService.createHold(eventId, request, user, queueToken);
            return ResponseEntity.ok(hold);
        } catch (RuntimeException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());

            // Return appropriate status codes
            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(error);
            } else if (e.getMessage().contains("Conflicting seats") ||
                    e.getMessage().contains("modified by another transaction")) {
                return ResponseEntity.status(409).body(error);
            } else if (e.getMessage().contains("Maximum") ||
                    e.getMessage().contains("not available")) {
                return ResponseEntity.status(422).body(error);
            } else {
                return ResponseEntity.badRequest().body(error);
            }
        }
    }

    @GetMapping("/holds/{holdId}")
    public ResponseEntity<?> getHold(
            @PathVariable Long holdId,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Authentication required");
            return ResponseEntity.status(401).body(error);
        }

        try {
            User user = (User) authentication.getPrincipal();
            HoldResponse hold = holdService.getHold(holdId, user);
            return ResponseEntity.ok(hold);
        } catch (RuntimeException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());

            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(error);
            } else if (e.getMessage().contains("Unauthorized")) {
                return ResponseEntity.status(403).body(error);
            } else {
                return ResponseEntity.badRequest().body(error);
            }
        }
    }

    @DeleteMapping("/holds/{holdId}")
    public ResponseEntity<?> releaseHold(
            @PathVariable Long holdId,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Authentication required");
            return ResponseEntity.status(401).body(error);
        }

        try {
            User user = (User) authentication.getPrincipal();
            holdService.releaseHold(holdId, user);

            Map<String, String> response = new HashMap<>();
            response.put("message", "Hold released successfully");
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());

            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(error);
            } else if (e.getMessage().contains("Unauthorized")) {
                return ResponseEntity.status(403).body(error);
            } else {
                return ResponseEntity.badRequest().body(error);
            }
        }
    }

    @GetMapping("/users/{userId}/events/{eventId}/holds")
    public ResponseEntity<?> getUserHolds(
            @PathVariable Long userId,
            @PathVariable Long eventId,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Authentication required");
            return ResponseEntity.status(401).body(error);
        }

        User user = (User) authentication.getPrincipal();

        // Users can only view their own holds, admins can view any
        if (!user.getId().equals(userId) && user.getRole() != User.Role.ADMIN) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Access denied");
            return ResponseEntity.status(403).body(error);
        }

        try {
            List<HoldResponse> holds = holdService.getUserActiveHolds(userId, eventId);
            return ResponseEntity.ok(holds);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }
}