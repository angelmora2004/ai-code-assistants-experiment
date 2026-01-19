package com.boleteria.repository;

import com.boleteria.model.Seat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SeatRepository extends JpaRepository<Seat, Long> {
    
    List<Seat> findByVenueIdOrderBySectionAscRowAscNumberAsc(Long venueId);
    
    List<Seat> findByVenueIdAndSection(Long venueId, String section);
    
    @Query("SELECT s FROM Seat s WHERE s.venue.id = :venueId AND s.section = :section AND s.row = :row ORDER BY s.number")
    List<Seat> findByVenueAndSectionAndRow(@Param("venueId") Long venueId, 
                                          @Param("section") String section, 
                                          @Param("row") String row);
    
    @Query("SELECT DISTINCT s.section FROM Seat s WHERE s.venue.id = :venueId ORDER BY s.section")
    List<String> findDistinctSectionsByVenueId(@Param("venueId") Long venueId);
}