package com.boleteria.service;

import com.boleteria.model.Event;
import com.boleteria.model.QueueEntry;
import com.boleteria.model.User;
import com.boleteria.repository.EventRepository;
import com.boleteria.repository.QueueEntryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@SuppressWarnings("null")
@Service
public class QueueService {
    
    private static final Logger logger = LoggerFactory.getLogger(QueueService.class);
    
    @Autowired
    private QueueEntryRepository queueEntryRepository;
    
    @Autowired
    private EventRepository eventRepository;
    
    @Value("${app.queue.admission-batch-size:5}")
    private int admissionBatchSize;
    
    @Value("${app.queue.admission-interval-seconds:10}")
    private int admissionIntervalSeconds;
    
    @Value("${app.queue.token-expiry-minutes:15}")
    private int tokenExpiryMinutes;
    
    // SSE emitters by queueId
    private final Map<Long, List<SseEmitter>> queueEmitters = new ConcurrentHashMap<>();

    @Transactional
    public Map<String, Object> enterQueue(Long eventId, User user) {
        logger.info("User {} entering queue for event {}", user.getId(), eventId);
        
        // Validate event exists and is high demand
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));
        
        if (!event.getHighDemand()) {
            throw new RuntimeException("This event does not require queue admission");
        }
        
        if (event.getStatus() != Event.EventStatus.EN_VENTA) {
            throw new RuntimeException("Event is not available for queue entry");
        }
        
        // Check if user is already in queue
        Optional<QueueEntry> existingEntry = queueEntryRepository.findByEventIdAndUserId(eventId, user.getId());
        if (existingEntry.isPresent()) {
            QueueEntry entry = existingEntry.get();
            if (entry.isActive()) {
                return buildQueueResponse(entry);
            }
        }
        
        // Get next position in queue
        Integer maxPosition = queueEntryRepository.findMaxPositionByEventId(eventId).orElse(0);
        int nextPosition = maxPosition + 1;
        
        // Create queue entry
        QueueEntry queueEntry = new QueueEntry(event, user, nextPosition);
        queueEntry = queueEntryRepository.save(queueEntry);
        
        logger.info("User {} added to queue at position {} for event {}", user.getId(), nextPosition, eventId);
        
        return buildQueueResponse(queueEntry);
    }
    
    public Map<String, Object> getQueueStatus(Long queueId) {
        QueueEntry entry = queueEntryRepository.findById(queueId)
                .orElseThrow(() -> new RuntimeException("Queue entry not found"));
        
        return buildQueueResponse(entry);
    }
    
    public QueueEntry getQueueByToken(String queueToken) {
        return queueEntryRepository.findByQueueToken(queueToken)
                .orElse(null);
    }
    
    // SSE Methods for Queue Streams
    public SseEmitter subscribeToQueueStream(Long queueId) {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);
        
        // Add emitter to the list for this queue
        queueEmitters.computeIfAbsent(queueId, k -> new CopyOnWriteArrayList<>()).add(emitter);
        
        // Remove emitter when completed or timed out
        emitter.onCompletion(() -> removeQueueEmitter(queueId, emitter));
        emitter.onTimeout(() -> removeQueueEmitter(queueId, emitter));
        emitter.onError((ex) -> removeQueueEmitter(queueId, emitter));
        
        logger.debug("New SSE subscription for queueId={}, total emitters={}", 
                    queueId, queueEmitters.get(queueId).size());
        
        return emitter;
    }
    
    // Scheduled task to admit users from queue in batches
    @Scheduled(fixedDelayString = "${app.queue.admission-interval-seconds:10}000")
    @Transactional
    public void processQueueAdmissions() {
        logger.debug("Processing queue admissions...");
        
        // Get events with high demand
        List<Event> highDemandEvents = eventRepository.findByHighDemandTrueAndStatus(Event.EventStatus.EN_VENTA);
        
        for (Event event : highDemandEvents) {
            try {
                processEventQueueAdmissions(event.getId());
            } catch (Exception e) {
                logger.error("Error processing queue for event {}: {}", event.getId(), e.getMessage(), e);
            }
        }
    }
    
    private void processEventQueueAdmissions(Long eventId) {
        // Get pending queue entries ordered by position
        List<QueueEntry> pendingEntries = queueEntryRepository.findPendingByEventIdOrderByPosition(eventId);
        
        if (pendingEntries.isEmpty()) {
            return;
        }
        
        // Check current admitted count (not expired)
        long currentAdmitted = queueEntryRepository.findAdmittedAndActiveByEventId(eventId, Instant.now()).size();
        
        // Calculate how many to admit
        int toAdmit = Math.min(admissionBatchSize, pendingEntries.size());
        
        logger.debug("Event {}: {} pending in queue, {} currently admitted, admitting {} more", 
                    eventId, pendingEntries.size(), currentAdmitted, toAdmit);
        
        // Admit users
        Instant tokenExpiry = Instant.now().plus(tokenExpiryMinutes, ChronoUnit.MINUTES);
        
        for (int i = 0; i < toAdmit; i++) {
            QueueEntry entry = pendingEntries.get(i);
            String queueToken = UUID.randomUUID().toString();
            
            entry.admit(queueToken, tokenExpiry);
            queueEntryRepository.save(entry);
            
            logger.info("Admitted user {} from queue for event {}, token expires at {}", 
                       entry.getUser().getId(), eventId, tokenExpiry);
            
            // Emit admission event
            emitQueueAdmission(entry);
        }
    }
    
    private void emitQueueAdmission(QueueEntry entry) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "QueueAdmission");
        event.put("queueId", entry.getId());
        event.put("admitted", true);
        event.put("queueToken", entry.getQueueToken());
        event.put("expiresAt", entry.getExpiresAt());
        event.put("timestamp", Instant.now());
        
        sendToQueueSubscribers(entry.getId(), event);
    }
    
    public void emitQueuePositionUpdate(Long queueId, int newPosition) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "QueuePositionUpdate");
        event.put("queueId", queueId);
        event.put("position", newPosition);
        event.put("admitted", false);
        event.put("timestamp", Instant.now());
        
        sendToQueueSubscribers(queueId, event);
    }
    
    private void sendToQueueSubscribers(Long queueId, Object data) {
        List<SseEmitter> emitters = queueEmitters.get(queueId);
        if (emitters == null || emitters.isEmpty()) {
            return;
        }
        
        List<SseEmitter> deadEmitters = new ArrayList<>();
        
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event()
                        .name("queue-update")
                        .data(data));
            } catch (IOException e) {
                logger.debug("Failed to send SSE event to emitter: {}", e.getMessage());
                deadEmitters.add(emitter);
            }
        }
        
        // Remove dead emitters
        emitters.removeAll(deadEmitters);
    }
    
    private void removeQueueEmitter(Long queueId, SseEmitter emitter) {
        List<SseEmitter> emitters = queueEmitters.get(queueId);
        if (emitters != null) {
            emitters.remove(emitter);
            if (emitters.isEmpty()) {
                queueEmitters.remove(queueId);
            }
        }
    }
    
    private Map<String, Object> buildQueueResponse(QueueEntry entry) {
        Map<String, Object> response = new HashMap<>();
        response.put("queueId", entry.getId());
        response.put("eventId", entry.getEvent().getId());
        response.put("position", entry.getPosition());
        response.put("admitted", entry.isAdmitted());
        response.put("queueToken", entry.getQueueToken());
        response.put("expiresAt", entry.getExpiresAt());
        response.put("createdAt", entry.getCreatedAt());
        
        // Calculate estimated position ahead
        if (!entry.isAdmitted()) {
            long aheadCount = queueEntryRepository.countAheadInQueue(entry.getEvent().getId(), entry.getPosition());
            response.put("estimatedAhead", aheadCount);
        }
        
        return response;
    }
}