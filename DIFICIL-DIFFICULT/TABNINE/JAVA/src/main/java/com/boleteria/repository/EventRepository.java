
package com.boleteria.repository;

import com.boleteria.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface EventRepository extends JpaRepository<Event, UUID> {

    @Query("SELECT e FROM Event e LEFT JOIN FETCH e.seats WHERE e.id = :id")
    Optional<Event> findByIdWithSeats(@Param("id") UUID id);
}
