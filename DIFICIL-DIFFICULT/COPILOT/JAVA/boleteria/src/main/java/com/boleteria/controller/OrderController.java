package com.boleteria.controller;

import com.boleteria.model.Order;
import com.boleteria.model.User;
import com.boleteria.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    @Autowired
    private OrderService orderService;

    @PostMapping
    public ResponseEntity<?> createOrder(
            @RequestBody Map<String, Object> requestBody,
            @RequestHeader("X-Idempotency-Key") String idempotencyKey,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Authentication required");
            return ResponseEntity.status(401).body(error);
        }

        if (idempotencyKey == null || idempotencyKey.trim().isEmpty()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "X-Idempotency-Key header is required");
            return ResponseEntity.badRequest().body(error);
        }

        try {
            Long holdId = Long.valueOf(requestBody.get("holdId").toString());
            User user = (User) authentication.getPrincipal();

            Order order = orderService.createOrder(holdId, idempotencyKey, user);
            return ResponseEntity.ok(order);
        } catch (NumberFormatException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Invalid holdId format");
            return ResponseEntity.badRequest().body(error);
        } catch (RuntimeException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());

            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(404).body(error);
            } else if (e.getMessage().contains("Unauthorized")) {
                return ResponseEntity.status(403).body(error);
            } else if (e.getMessage().contains("expired") ||
                    e.getMessage().contains("released")) {
                return ResponseEntity.status(422).body(error);
            } else {
                return ResponseEntity.badRequest().body(error);
            }
        }
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<?> getOrder(
            @PathVariable Long orderId,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Authentication required");
            return ResponseEntity.status(401).body(error);
        }

        try {
            Order order = orderService.getOrderById(orderId);
            if (order == null) {
                Map<String, String> error = new HashMap<>();
                error.put("error", "Order not found");
                return ResponseEntity.status(404).body(error);
            }

            User user = (User) authentication.getPrincipal();

            // Users can only view their own orders, admins can view any
            if (!order.getUser().getId().equals(user.getId()) && user.getRole() != User.Role.ADMIN) {
                Map<String, String> error = new HashMap<>();
                error.put("error", "Access denied");
                return ResponseEntity.status(403).body(error);
            }

            return ResponseEntity.ok(order);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }

    @GetMapping(value = "/{orderId}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter getOrderStream(
            @PathVariable Long orderId,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            // For SSE, we can't return a proper error response, so we return a closed
            // emitter
            SseEmitter emitter = new SseEmitter(0L);
            emitter.completeWithError(new RuntimeException("Authentication required"));
            return emitter;
        }

        try {
            Order order = orderService.getOrderById(orderId);
            if (order == null) {
                SseEmitter emitter = new SseEmitter(0L);
                emitter.completeWithError(new RuntimeException("Order not found"));
                return emitter;
            }

            User user = (User) authentication.getPrincipal();

            // Users can only stream their own orders, admins can stream any
            if (!order.getUser().getId().equals(user.getId()) && user.getRole() != User.Role.ADMIN) {
                SseEmitter emitter = new SseEmitter(0L);
                emitter.completeWithError(new RuntimeException("Access denied"));
                return emitter;
            }

            return orderService.subscribeToOrderStream(orderId);
        } catch (Exception e) {
            SseEmitter emitter = new SseEmitter(0L);
            emitter.completeWithError(e);
            return emitter;
        }
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getUserOrders(
            @PathVariable Long userId,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Authentication required");
            return ResponseEntity.status(401).body(error);
        }

        User user = (User) authentication.getPrincipal();

        // Users can only view their own orders, admins can view any
        if (!user.getId().equals(userId) && user.getRole() != User.Role.ADMIN) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Access denied");
            return ResponseEntity.status(403).body(error);
        }

        try {
            List<Order> orders = orderService.getUserOrders(userId);
            return ResponseEntity.ok(orders);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }
}