package com.dificil.repository;

import com.dificil.entity.QueueEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface QueueEntryRepository extends JpaRepository<QueueEntry, Long> {
    Optional<QueueEntry> findByEventIdAndUserId(Long eventId, Long userId);
    List<QueueEntry> findByEventIdOrderByPosition(Long eventId);
    List<QueueEntry> findByExpiresAtBefore(Instant expiresAt);
}
