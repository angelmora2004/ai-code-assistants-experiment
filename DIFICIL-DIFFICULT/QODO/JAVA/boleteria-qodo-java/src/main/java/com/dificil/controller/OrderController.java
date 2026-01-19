package com.dificil.controller;

import com.dificil.dto.*;
import com.dificil.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/orders")
@CrossOrigin(origins = "*", maxAge = 3600)
public class OrderController {

    @Autowired
    private OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderDto> createOrder(
            @RequestHeader("X-Idempotency-Key") String idempotencyKey,
            @RequestBody CreateOrderRequest request,
            HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        System.out.println("=== CreateOrder Request ===");
        System.out.println("userId from filter: " + userId);
        System.out.println("holdId from request: " + request.getHoldId());
        System.out.println("idempotencyKey: " + idempotencyKey);

        if (userId == null) {
            System.out.println("ERROR: userId is null!");
            return new ResponseEntity<>(HttpStatus.UNAUTHORIZED);
        }

        try {
            OrderDto order = orderService.createOrder(userId, request.getHoldId(), idempotencyKey);
            System.out.println("Order created successfully: " + order.getOrderId());
            return new ResponseEntity<>(order, HttpStatus.CREATED);
        } catch (Exception e) {
            System.out.println("ERROR creating order: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }

    @GetMapping
    public ResponseEntity<java.util.List<OrderDto>> getUserOrders(HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        if (userId == null) {
            return new ResponseEntity<>(HttpStatus.UNAUTHORIZED);
        }
        java.util.List<OrderDto> orders = orderService.getUserOrders(userId);
        return ResponseEntity.ok(orders);
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDto> getOrder(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        if (userId == null) {
            return new ResponseEntity<>(HttpStatus.UNAUTHORIZED);
        }
        OrderDto order = orderService.getOrderById(id, userId);
        return ResponseEntity.ok(order);
    }

}
