package com.boleteria.repository;

import com.boleteria.model.PriceTier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PriceTierRepository extends JpaRepository<PriceTier, Long> {
    
    List<PriceTier> findByEventIdOrderBySection(Long eventId);
    
    List<PriceTier> findByEventIdOrderByPriceAsc(Long eventId);
    
    Optional<PriceTier> findByEventIdAndSection(Long eventId, String section);
    
    @Query("SELECT DISTINCT pt.section FROM PriceTier pt WHERE pt.event.id = :eventId ORDER BY pt.section")
    List<String> findDistinctSectionsByEventId(@Param("eventId") Long eventId);
}