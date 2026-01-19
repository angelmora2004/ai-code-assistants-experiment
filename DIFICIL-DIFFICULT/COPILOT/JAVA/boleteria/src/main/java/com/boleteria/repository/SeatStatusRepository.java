package com.boleteria.repository;

import com.boleteria.model.SeatStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
public interface SeatStatusRepository extends JpaRepository<SeatStatus, Long> {
    
    @Query("SELECT ss FROM SeatStatus ss LEFT JOIN FETCH ss.seat WHERE ss.event.id = :eventId ORDER BY ss.seat.section, ss.seat.row, ss.seat.number")
    List<SeatStatus> findByEventIdWithSeat(@Param("eventId") Long eventId);
    
    @Query("SELECT ss FROM SeatStatus ss WHERE ss.event.id = :eventId AND ss.seat.id IN :seatIds")
    List<SeatStatus> findByEventIdAndSeatIds(@Param("eventId") Long eventId, @Param("seatIds") List<Long> seatIds);
    
    Optional<SeatStatus> findByEventIdAndSeatId(Long eventId, Long seatId);
    
    @Query("SELECT ss FROM SeatStatus ss WHERE ss.event.id = :eventId AND ss.status = 'AVAILABLE' ORDER BY ss.seat.section, ss.seat.row, ss.seat.number")
    List<SeatStatus> findAvailableSeatsByEventId(@Param("eventId") Long eventId);
    
    @Query("SELECT ss FROM SeatStatus ss WHERE ss.hold.id = :holdId")
    List<SeatStatus> findByHoldId(@Param("holdId") Long holdId);
    
    @Query("SELECT COUNT(ss) FROM SeatStatus ss WHERE ss.event.id = :eventId AND ss.status = :status")
    long countByEventIdAndStatus(@Param("eventId") Long eventId, @Param("status") SeatStatus.Status status);
    
    @Modifying
    @Transactional
    @Query("UPDATE SeatStatus ss SET ss.status = 'AVAILABLE', ss.hold = null WHERE ss.hold.id = :holdId")
    int releaseSeatsFromHold(@Param("holdId") Long holdId);
    
    @Modifying
    @Transactional
    @Query("UPDATE SeatStatus ss SET ss.status = 'SOLD', ss.order = :order WHERE ss.hold.id = :holdId")
    int markSeatsAsSold(@Param("holdId") Long holdId, @Param("order") com.boleteria.model.Order order);
    
    @Query("SELECT ss FROM SeatStatus ss WHERE ss.event.id = :eventId AND ss.seat.section = :section AND ss.status = 'AVAILABLE' ORDER BY ss.seat.row, ss.seat.number")
    List<SeatStatus> findAvailableSeatsByEventIdAndSection(@Param("eventId") Long eventId, @Param("section") String section);
}