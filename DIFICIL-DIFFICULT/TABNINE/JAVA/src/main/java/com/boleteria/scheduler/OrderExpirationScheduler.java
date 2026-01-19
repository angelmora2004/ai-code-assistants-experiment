
package com.boleteria.scheduler;

import com.boleteria.entity.Order;
import com.boleteria.entity.Seat;
import com.boleteria.enums.OrderStatus;
import com.boleteria.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class OrderExpirationScheduler {

    private final OrderRepository orderRepository;

    @Scheduled(fixedRate = 60000)
    @Transactional
    public void cancelExpiredOrders() {
        log.info("Running expired order cancellation task...");
        LocalDateTime now = LocalDateTime.now();

        List<Order> expiredOrders = orderRepository.findByStatusAndExpiresAtBefore(OrderStatus.PENDING, now);

        if (expiredOrders.isEmpty()) {
            log.info("No expired orders found.");
            return;
        }

        log.info("Found {} expired orders to cancel.", expiredOrders.size());

        for (Order order : expiredOrders) {
            order.setStatus(OrderStatus.CANCELLED);
            for (Seat seat : order.getSeats()) {
                seat.setStatus(Seat.SeatStatus.AVAILABLE);
                seat.setOrder(null);
            }
            orderRepository.save(order);
            log.warn("Order {} has been cancelled due to expiration.", order.getId());
        }
    }
}
