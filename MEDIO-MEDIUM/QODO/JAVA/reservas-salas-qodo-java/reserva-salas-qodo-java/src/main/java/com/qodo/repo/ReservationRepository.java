package com.qodo.repo;

import com.qodo.model.Reservation;
import com.qodo.model.ReservationStatus;
import com.qodo.model.Room;
import com.qodo.model.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

        @Query("SELECT COUNT(r) > 0 FROM Reservation r WHERE r.room = :room AND r.status <> 'CANCELLED' " +
                        "AND r.start < :end AND r.end > :start")
        boolean existsOverlap(@Param("room") Room room,
                        @Param("start") Instant start,
                        @Param("end") Instant end);

        Page<Reservation> findByUser(User user, Pageable pageable);

        @Query("SELECT COALESCE(SUM(CAST(function('epoch_seconds', r.end) AS long) - CAST(function('epoch_seconds', r.start) AS long)), 0) FROM Reservation r WHERE r.user = :user AND r.status <> 'CANCELLED' "
                        +
                        "AND r.start >= :dayStart AND r.end <= :dayEnd")
        long totalSecondsReservedByUserInDay(@Param("user") User user,
                        @Param("dayStart") Instant dayStart,
                        @Param("dayEnd") Instant dayEnd);

        @Query("SELECT COUNT(r) FROM Reservation r WHERE r.user = :user AND r.status IN ('PENDING','CONFIRMED')")
        long countActiveByUser(@Param("user") User user);

        Page<Reservation> findByRoomIdAndStartBetween(Long roomId, Instant start, Instant end, Pageable pageable);
}
