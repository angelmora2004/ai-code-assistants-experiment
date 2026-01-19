package com.boleteria.repository;

import com.boleteria.model.Hold;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface HoldRepository extends JpaRepository<Hold, Long> {

    @Query("SELECT h FROM Hold h WHERE h.user.id = :userId AND h.event.id = :eventId AND h.releasedAt IS NULL ORDER BY h.createdAt DESC")
    List<Hold> findActiveHoldsByUserAndEvent(@Param("userId") Long userId, @Param("eventId") Long eventId);

    @Query("SELECT h FROM Hold h WHERE h.expiresAt < :now AND h.releasedAt IS NULL")
    List<Hold> findExpiredHolds(@Param("now") Instant now);

    @Query("SELECT h FROM Hold h LEFT JOIN FETCH h.seats WHERE h.id = :holdId")
    Hold findByIdWithSeats(@Param("holdId") Long holdId);

    @Query("SELECT COUNT(ss) FROM SeatStatus ss WHERE ss.hold.user.id = :userId AND ss.hold.event.id = :eventId AND ss.status = 'HELD'")
    long countHeldSeatsByUserAndEvent(@Param("userId") Long userId, @Param("eventId") Long eventId);
}