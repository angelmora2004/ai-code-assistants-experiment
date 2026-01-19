
package com.boleteria.service;

import com.boleteria.dto.OrderDetailDto;
import com.boleteria.entity.*;
import com.boleteria.enums.OrderStatus;
import com.boleteria.exception.ResourceNotFoundException;
import com.boleteria.exception.SeatNotAvailableException;
import com.boleteria.repository.EventRepository;
import com.boleteria.repository.OrderRepository;
import com.boleteria.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final SeatRepository seatRepository;
    private final EventRepository eventRepository;

    @Value("${app.order.hold-duration-minutes:15}")
    private int holdDurationMinutes;

    @Override
    @Transactional
    public Order createOrder(UUID eventId, List<UUID> seatIds, User user) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));

        List<Seat> seats = seatRepository.findByIdsWithLock(seatIds);

        if (seats.size() != seatIds.size()) {
            throw new ResourceNotFoundException("One or more seats not found.");
        }

        for (Seat seat : seats) {
            if (seat.getStatus() != Seat.SeatStatus.AVAILABLE) {
                throw new SeatNotAvailableException("Seat " + seat.getSeatNumber() + " is not available.");
            }
            if (!seat.getEvent().getId().equals(eventId)) {
                throw new IllegalArgumentException(
                        "Seat " + seat.getSeatNumber() + " does not belong to event " + eventId);
            }
        }

        double totalPrice = seats.stream().mapToDouble(Seat::getPrice).sum();

        Order order = new Order();
        order.setUser(user);
        order.setEvent(event);
        order.setStatus(OrderStatus.PENDING);
        order.setTotalPrice(totalPrice);
        order.setExpiresAt(LocalDateTime.now().plusMinutes(holdDurationMinutes));

        seats.forEach(seat -> {
            seat.setStatus(Seat.SeatStatus.HELD);
            seat.setOrder(order);
        });

        order.setSeats(seats);

        return orderRepository.save(order);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDetailDto findOrderDetailsById(UUID orderId) {
        Order order = orderRepository.findByIdWithSeats(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));
        return OrderDetailDto.fromEntity(order);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Order> findAllOrders() {
        return orderRepository.findAll();
    }
}
