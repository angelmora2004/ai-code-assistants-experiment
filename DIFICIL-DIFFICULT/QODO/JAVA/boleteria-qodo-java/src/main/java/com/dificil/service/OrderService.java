package com.dificil.service;

import com.dificil.dto.OrderDto;
import com.dificil.entity.*;
import com.dificil.exception.*;
import com.dificil.repository.*;
import jakarta.persistence.EntityManager;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private HoldRepository holdRepository;

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private PriceTierRepository priceTierRepository;

    @Transactional
    public OrderDto createOrder(Long userId, Long holdId, String idempotencyKey) {
        System.out.println("=== OrderService.createOrder ===");
        System.out.println("userId: " + userId);
        System.out.println("holdId: " + holdId);

        // Check idempotency
        if (orderRepository.findByIdempotencyKey(idempotencyKey).isPresent()) {
            System.out.println("Order already exists with idempotencyKey: " + idempotencyKey);
            Order existing = orderRepository.findByIdempotencyKey(idempotencyKey).get();
            return toOrderDto(existing);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        System.out.println("User found: " + user.getEmail());

        Hold hold = holdRepository.findById(holdId)
                .orElseThrow(() -> new ResourceNotFoundException("Hold not found"));
        System.out.println("Hold found: " + hold.getId());

        Event event = hold.getEvent();

        if (!hold.getUser().getId().equals(userId)) {
            throw new ConflictException("Hold does not belong to user");
        }

        if (hold.getExpiresAt().isBefore(Instant.now())) {
            throw new ConflictException("Hold has expired");
        }

        // Calculate total
        Long eventId = event.getId();
        List<Ticket> heldTickets = ticketRepository.findByEventIdAndStatus(eventId, SeatStatus.HELD)
                .stream()
                .filter(t -> t.getHold() != null && t.getHold().getId().equals(holdId))
                .collect(Collectors.toList());

        BigDecimal total = BigDecimal.ZERO;
        for (Ticket ticket : heldTickets) {
            PriceTier tier = priceTierRepository.findByEventIdAndSection(eventId, ticket.getSeat().getSection())
                    .orElseThrow(() -> new ResourceNotFoundException("Price tier not found"));
            total = total.add(tier.getPrice());
        }
        System.out.println("Total calculated: " + total);

        // Create order with PAID status (simplified - no payment gateway)
        Order order = Order.builder()
                .user(user)
                .event(event)
                .hold(hold)
                .total(total)
                .status(OrderStatus.PAID)
                .paidAt(Instant.now())
                .idempotencyKey(idempotencyKey)
                .build();

        final Order savedOrder = orderRepository.save(order);
        System.out.println("Order saved with ID: " + savedOrder.getId() + ", user_id: " + savedOrder.getUser().getId());
        
        // Flush to ensure database persistence immediately
        entityManager.flush();
        System.out.println("EntityManager flushed - order should be in database now");
        
        // Verify order was saved
        Order verifyOrder = orderRepository.findById(savedOrder.getId()).orElse(null);
        if (verifyOrder != null) {
            System.out.println("Verification: Order found in database with user_id: " + verifyOrder.getUser().getId());
        } else {
            System.out.println("ERROR: Order not found in database after flush!");
        }

        // Update all held tickets to SOLD and associate with order
        heldTickets.forEach(ticket -> {
            ticket.setStatus(SeatStatus.SOLD);
            ticket.setOrder(savedOrder);
            ticket.setHold(null); // Clear the hold reference first
            ticket.setVersion(ticket.getVersion() + 1);
            ticketRepository.save(ticket);
        });
        System.out.println("Tickets updated: " + heldTickets.size());
        entityManager.flush();
        System.out.println("Tickets flushed to database");

        // Clear the hold reference from order BEFORE deleting the hold
        savedOrder.setHold(null);
        orderRepository.save(savedOrder);
        entityManager.flush();
        System.out.println("Order's hold reference cleared");

        // Now safe to delete the hold
        holdRepository.deleteById(holdId);
        System.out.println("Hold deleted");
        entityManager.flush();
        System.out.println("Hold deletion flushed");

        // Final verification
        List<Order> userOrders = orderRepository.findByUserId(userId);
        System.out.println("Final verification - Orders for user " + userId + ": " + userOrders.size());
        for (Order o : userOrders) {
            System.out.println("  - Order ID: " + o.getId() + ", user_id: " + o.getUser().getId());
        }

        return toOrderDto(savedOrder);
    }

    public OrderDto getOrderById(Long orderId, Long userId) {
        Order order = orderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        return toOrderDto(order);
    }

    public List<OrderDto> getUserOrders(Long userId) {
        System.out.println("=== OrderService.getUserOrders ===");
        System.out.println("Fetching orders for user: " + userId);
        List<Order> orders = orderRepository.findByUserId(userId);
        System.out.println("Found " + orders.size() + " orders");
        for (Order order : orders) {
            System.out.println("  - Order ID: " + order.getId() + ", status: " + order.getStatus());
        }
        return orders.stream()
                .map(this::toOrderDto)
                .collect(Collectors.toList());
    }

    private OrderDto toOrderDto(Order order) {
        return OrderDto.builder()
                .orderId(order.getId())
                .eventName(order.getEvent() != null ? order.getEvent().getName() : "Desconocido")
                .status(order.getStatus().toString())
                .total(order.getTotal())
                .createdAt(order.getCreatedAt())
                .paidAt(order.getPaidAt())
                .build();
    }

}
