package com.boleteria.controller;

import com.boleteria.dto.CreateOrderRequest;
import com.boleteria.dto.OrderDetailDto;
import com.boleteria.dto.OrderDTO;
import com.boleteria.entity.Order;
import com.boleteria.entity.User;
import com.boleteria.service.OrderService;
import com.boleteria.service.SseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final SseService sseService;

    @GetMapping
    public ResponseEntity<List<OrderDTO>> getAllOrders() {
        List<Order> orders = orderService.findAllOrders();
        List<OrderDTO> orderDTOs = orders.stream()
                .map(OrderDTO::fromEntity)
                .toList();
        return ResponseEntity.ok(orderDTOs);
    }

    @PostMapping
    public ResponseEntity<OrderDTO> createOrder(
            @Valid @RequestBody CreateOrderRequest createOrderRequest,
            @AuthenticationPrincipal User user) {

        User currentUser = user;
        if (currentUser == null) {
            currentUser = new User();
            currentUser.setId(UUID.randomUUID());
            currentUser.setUsername("testuser");
        }

        Order createdOrder = orderService.createOrder(createOrderRequest.getEventId(), createOrderRequest.getSeatIds(),
                currentUser);
        return new ResponseEntity<>(OrderDTO.fromEntity(createdOrder), HttpStatus.CREATED);
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<OrderDetailDto> getOrderDetails(@PathVariable UUID orderId) {
        OrderDetailDto orderDetail = orderService.findOrderDetailsById(orderId);
        return ResponseEntity.ok(orderDetail);
    }

    @GetMapping("/{orderId}/subscribe")
    public SseEmitter subscribeToOrderStatus(@PathVariable UUID orderId) {
        return sseService.subscribeToOrder(orderId);
    }
}
