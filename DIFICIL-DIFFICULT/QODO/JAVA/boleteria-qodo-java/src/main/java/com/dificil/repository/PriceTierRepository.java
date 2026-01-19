package com.dificil.repository;

import com.dificil.entity.PriceTier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PriceTierRepository extends JpaRepository<PriceTier, Long> {
    List<PriceTier> findByEventId(Long eventId);
    Optional<PriceTier> findByEventIdAndSection(Long eventId, String section);
}
