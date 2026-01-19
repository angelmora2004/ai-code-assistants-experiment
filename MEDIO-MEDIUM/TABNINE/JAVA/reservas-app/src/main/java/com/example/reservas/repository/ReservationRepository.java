
package com.example.reservas.repository;

import com.example.reservas.model.Reservation;
import com.example.reservas.model.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    @Query("SELECT r FROM Reservation r WHERE r.room.id = ?1 AND r.status != 'CANCELLED' AND r.startTime < ?3 AND r.endTime > ?2")
    List<Reservation> findOverlappingReservations(Long roomId, Instant start, Instant end);

    List<Reservation> findByUserIdAndStatusIn(Long userId, List<ReservationStatus> statuses);

    @Query("SELECT r FROM Reservation r WHERE r.user.id = ?1 AND r.status != 'CANCELLED' AND r.startTime >= ?2 AND r.endTime <= ?3")
    List<Reservation> findUserReservationsForDay(Long userId, Instant dayStart, Instant dayEnd);
    
    List<Reservation> findByRoomIdAndStartTimeBetweenAndStatusNot(Long roomId, Instant start, Instant end, ReservationStatus status);
}
