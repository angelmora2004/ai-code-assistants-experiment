package com.boleteria.repository;

import com.boleteria.model.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByUserIdAndEventIdAndIdempotencyKey(Long userId, Long eventId, String idempotencyKey);

    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("SELECT o FROM Order o WHERE o.event.id = :eventId ORDER BY o.createdAt DESC")
    List<Order> findByEventIdOrderByCreatedAtDesc(@Param("eventId") Long eventId);

    @Query("SELECT o FROM Order o WHERE o.status = 'PENDING' AND o.createdAt < :cutoffTime")
    List<Order> findExpiredPendingOrders(@Param("cutoffTime") java.time.Instant cutoffTime);

    @Query("SELECT o FROM Order o LEFT JOIN FETCH o.hold WHERE o.id = :orderId")
    Order findByIdWithHold(@Param("orderId") Long orderId);
}