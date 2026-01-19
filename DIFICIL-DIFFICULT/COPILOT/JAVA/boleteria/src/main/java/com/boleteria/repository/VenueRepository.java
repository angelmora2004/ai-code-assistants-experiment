package com.boleteria.repository;

import com.boleteria.model.Venue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VenueRepository extends JpaRepository<Venue, Long> {
    
    List<Venue> findByNameContainingIgnoreCase(String name);
    
    @Query("SELECT v FROM Venue v LEFT JOIN FETCH v.seats")
    List<Venue> findAllWithSeats();
}