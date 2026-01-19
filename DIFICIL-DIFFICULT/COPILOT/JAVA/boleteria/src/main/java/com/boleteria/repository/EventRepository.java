package com.boleteria.repository;

import com.boleteria.model.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    
    List<Event> findByStatusOrderByStartAtAsc(Event.EventStatus status);
    
    @Query("SELECT e FROM Event e WHERE e.startAt >= :now ORDER BY e.startAt ASC")
    List<Event> findUpcomingEvents(@Param("now") Instant now);
    
    @Query("SELECT e FROM Event e WHERE e.venue.id = :venueId ORDER BY e.startAt ASC")
    List<Event> findByVenueId(@Param("venueId") Long venueId);
    
    @Query("SELECT e FROM Event e LEFT JOIN FETCH e.venue WHERE e.id = :eventId")
    Event findByIdWithVenue(@Param("eventId") Long eventId);
    
    List<Event> findByHighDemandTrueAndStatus(Event.EventStatus status);
}