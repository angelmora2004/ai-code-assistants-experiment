package com.boleteria.controller;

import com.boleteria.model.User;
import com.boleteria.service.QueueService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/queue")
@CrossOrigin(origins = "*")
public class QueueController {
    
    @Autowired
    private QueueService queueService;
    
    @PostMapping("/events/{eventId}/enter")
    public ResponseEntity<?> enterQueue(
            @PathVariable Long eventId,
            Authentication authentication) {
        
        if (authentication == null || !authentication.isAuthenticated()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Authentication required");
            return ResponseEntity.status(401).body(error);
        }
        
        try {
            User user = (User) authentication.getPrincipal();
            Map<String, Object> queueInfo = queueService.enterQueue(eventId, user);
            return ResponseEntity.ok(queueInfo);
        } catch (RuntimeException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            
            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(error);
            } else if (e.getMessage().contains("not require queue") || 
                      e.getMessage().contains("not available")) {
                return ResponseEntity.status(422).body(error);
            } else {
                return ResponseEntity.badRequest().body(error);
            }
        }
    }
    
    @GetMapping("/{queueId}")
    public ResponseEntity<?> getQueueStatus(
            @PathVariable Long queueId,
            Authentication authentication) {
        
        if (authentication == null || !authentication.isAuthenticated()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Authentication required");
            return ResponseEntity.status(401).body(error);
        }
        
        try {
            Map<String, Object> queueStatus = queueService.getQueueStatus(queueId);
            return ResponseEntity.ok(queueStatus);
        } catch (RuntimeException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            
            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(error);
            } else {
                return ResponseEntity.status(500).body(error);
            }
        }
    }
    
    @GetMapping(value = "/{queueId}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter getQueueStream(
            @PathVariable Long queueId,
            Authentication authentication) {
        
        if (authentication == null || !authentication.isAuthenticated()) {
            // For SSE, we can't return a proper error response, so we return a closed emitter
            SseEmitter emitter = new SseEmitter(0L);
            emitter.completeWithError(new RuntimeException("Authentication required"));
            return emitter;
        }
        
        try {
            // Verify queue exists and user has access
            queueService.getQueueStatus(queueId);
            return queueService.subscribeToQueueStream(queueId);
        } catch (RuntimeException e) {
            SseEmitter emitter = new SseEmitter(0L);
            emitter.completeWithError(e);
            return emitter;
        }
    }
}