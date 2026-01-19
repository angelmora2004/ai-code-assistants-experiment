package com.dificil.repository;

import com.dificil.entity.Hold;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface HoldRepository extends JpaRepository<Hold, Long> {
    List<Hold> findByEventIdAndUserId(Long eventId, Long userId);
    List<Hold> findByExpiresAtBefore(Instant expiresAt);
}
