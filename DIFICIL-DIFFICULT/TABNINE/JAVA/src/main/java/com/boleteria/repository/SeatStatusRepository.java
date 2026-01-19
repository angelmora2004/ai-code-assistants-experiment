package com.boleteria.repository;

import com.boleteria.entity.SeatStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SeatStatusRepository extends JpaRepository<SeatStatus, UUID> {
    List<SeatStatus> findByHoldId(UUID holdId);

    @Query("SELECT COUNT(ss) FROM SeatStatus ss WHERE ss.event.id = :eventId AND ss.status = :status")
    long countByUserAndEventAndStatus(@Param("eventId") UUID userId, @Param("eventId") UUID eventId,
            @Param("status") SeatStatus.SeatStatusValue status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ss FROM SeatStatus ss WHERE ss.event.id = :eventId AND ss.id IN :seatIds AND ss.status = 'AVAILABLE'")
    List<SeatStatus> findAvailableSeatsForUpdate(@Param("eventId") UUID eventId, @Param("seatIds") List<UUID> seatIds);
}
