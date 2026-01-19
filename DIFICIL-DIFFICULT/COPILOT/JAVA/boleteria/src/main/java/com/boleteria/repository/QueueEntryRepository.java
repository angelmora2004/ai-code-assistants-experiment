package com.boleteria.repository;

import com.boleteria.model.QueueEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface QueueEntryRepository extends JpaRepository<QueueEntry, Long> {
    
    Optional<QueueEntry> findByEventIdAndUserId(Long eventId, Long userId);
    
    Optional<QueueEntry> findByQueueToken(String queueToken);
    
    @Query("SELECT qe FROM QueueEntry qe WHERE qe.event.id = :eventId AND qe.admittedAt IS NULL ORDER BY qe.position ASC")
    List<QueueEntry> findPendingByEventIdOrderByPosition(@Param("eventId") Long eventId);
    
    @Query("SELECT qe FROM QueueEntry qe WHERE qe.event.id = :eventId AND qe.admittedAt IS NOT NULL AND (qe.expiresAt IS NULL OR qe.expiresAt > :now)")
    List<QueueEntry> findAdmittedAndActiveByEventId(@Param("eventId") Long eventId, @Param("now") Instant now);
    
    @Query("SELECT COUNT(qe) FROM QueueEntry qe WHERE qe.event.id = :eventId AND qe.position < :position AND qe.admittedAt IS NULL")
    long countAheadInQueue(@Param("eventId") Long eventId, @Param("position") Integer position);
    
    @Query("SELECT MAX(qe.position) FROM QueueEntry qe WHERE qe.event.id = :eventId")
    Optional<Integer> findMaxPositionByEventId(@Param("eventId") Long eventId);
    
    @Modifying
    @Transactional
    @Query("UPDATE QueueEntry qe SET qe.position = qe.position - 1 WHERE qe.event.id = :eventId AND qe.position > :removedPosition AND qe.admittedAt IS NULL")
    int updatePositionsAfterRemoval(@Param("eventId") Long eventId, @Param("removedPosition") Integer removedPosition);
    
    @Query("SELECT qe FROM QueueEntry qe WHERE qe.expiresAt IS NOT NULL AND qe.expiresAt < :now AND qe.admittedAt IS NOT NULL")
    List<QueueEntry> findExpiredAdmittedEntries(@Param("now") Instant now);
}