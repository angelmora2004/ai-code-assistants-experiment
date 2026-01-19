
package com.boleteria.repository;

import com.boleteria.entity.Order;
import com.boleteria.enums.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, UUID> {

    @Query("SELECT o FROM Order o JOIN FETCH o.seats WHERE o.id = :orderId")
    Optional<Order> findByIdWithSeats(@Param("orderId") UUID orderId);

    Optional<Order> findByPaymentIntentId(String paymentIntentId);

    List<Order> findByStatusAndExpiresAtBefore(OrderStatus status, LocalDateTime now);
}
