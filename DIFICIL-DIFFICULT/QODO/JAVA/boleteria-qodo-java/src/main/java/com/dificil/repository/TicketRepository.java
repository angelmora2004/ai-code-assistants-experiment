package com.dificil.repository;

import com.dificil.entity.Ticket;
import com.dificil.entity.SeatStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long> {
    List<Ticket> findByEventId(Long eventId);
    List<Ticket> findByEventIdAndStatus(Long eventId, SeatStatus status);
    Ticket findByEventIdAndSeatId(Long eventId, Long seatId);
    
    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.event.id = ?1 AND t.status = ?2")
    Long countByEventIdAndStatus(Long eventId, SeatStatus status);
}
