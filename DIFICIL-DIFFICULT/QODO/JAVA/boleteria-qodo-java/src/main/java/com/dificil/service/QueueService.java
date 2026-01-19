package com.dificil.service;

import com.dificil.dto.QueueEntryDto;
import com.dificil.entity.*;
import com.dificil.exception.ConflictException;
import com.dificil.exception.ResourceNotFoundException;
import com.dificil.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class QueueService {

    private static final int QUEUE_TTL_MINUTES = 30;
    private static final int ADMISSION_RATE_PER_SECOND = 10;

    @Autowired
    private QueueEntryRepository queueEntryRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public QueueEntryDto enterQueue(Long eventId, Long userId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Check if already in queue
        queueEntryRepository.findByEventIdAndUserId(eventId, userId)
                .ifPresent(entry -> {
                    throw new ConflictException("User already in queue");
                });

        // Get position (count + 1)
        long position = queueEntryRepository.findByEventIdOrderByPosition(eventId).size() + 1;

        QueueEntry entry = QueueEntry.builder()
                .event(event)
                .user(user)
                .position(position)
                .expiresAt(Instant.now().plus(QUEUE_TTL_MINUTES, ChronoUnit.MINUTES))
                .build();

        entry = queueEntryRepository.save(entry);

        return toQueueEntryDto(entry);
    }

    @Transactional
    public void admitUsersFromQueue(Long eventId) {
        List<QueueEntry> queueEntries = queueEntryRepository.findByEventIdOrderByPosition(eventId);

        int admitted = 0;
        for (QueueEntry entry : queueEntries) {
            if (entry.getAdmittedAt() == null && admitted < ADMISSION_RATE_PER_SECOND) {
                entry.setAdmittedAt(Instant.now());
                queueEntryRepository.save(entry);
                admitted++;
            }
        }
    }

    @Transactional
    public void removeExpiredQueueEntries() {
        List<QueueEntry> expiredEntries = queueEntryRepository.findByExpiresAtBefore(Instant.now());
        queueEntryRepository.deleteAll(expiredEntries);
    }

    public QueueEntryDto getQueuePosition(Long queueId) {
        QueueEntry entry = queueEntryRepository.findById(queueId)
                .orElseThrow(() -> new ResourceNotFoundException("Queue entry not found"));
        return toQueueEntryDto(entry);
    }

    private QueueEntryDto toQueueEntryDto(QueueEntry entry) {
        return QueueEntryDto.builder()
                .queueId(entry.getId())
                .position(entry.getPosition())
                .admitted(entry.getAdmittedAt() != null)
                .admittedAt(entry.getAdmittedAt())
                .expiresAt(entry.getExpiresAt())
                .build();
    }

}
