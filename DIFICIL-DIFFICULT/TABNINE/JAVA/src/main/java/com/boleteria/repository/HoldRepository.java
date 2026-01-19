package com.boleteria.repository;

import com.boleteria.entity.Hold;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface HoldRepository extends JpaRepository<Hold, UUID> {
    List<Hold> findByExpiresAtBefore(Instant instant);
}
