
package com.boleteria.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Slf4j
@Service
public class SseService {

    private final Map<UUID, List<SseEmitter>> eventEmitters = new ConcurrentHashMap<>();
    private final Map<UUID, SseEmitter> orderEmitters = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;

    public SseService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    // --- Event Channel ---

    public SseEmitter subscribeToEvent(UUID eventId) {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);
        List<SseEmitter> emitters = this.eventEmitters.computeIfAbsent(eventId, k -> new CopyOnWriteArrayList<>());
        emitters.add(emitter);

        emitter.onCompletion(() -> {
            log.info("Emitter completed for event {}", eventId);
            emitters.remove(emitter);
        });
        emitter.onTimeout(() -> {
            log.warn("Emitter timed out for event {}", eventId);
            emitters.remove(emitter);
        });
        emitter.onError(e -> {
            log.error("Emitter error for event {}: {}", eventId, e.getMessage());
            emitters.remove(emitter);
        });

        log.info("New client subscribed to event {}", eventId);
        return emitter;
    }

    public void emitSeatHeld(UUID eventId, List<UUID> seatIds) {
        sendToEventChannel(eventId, "seat-held", Map.of("seatIds", seatIds));
    }

    public void emitSeatReleased(UUID eventId, List<UUID> seatIds) {
        sendToEventChannel(eventId, "seat-released", Map.of("seatIds", seatIds));
    }

    public void emitSeatSold(UUID eventId, List<UUID> seatIds) {
        sendToEventChannel(eventId, "seat-sold", Map.of("seatIds", seatIds));
    }

    // --- Order Channel ---

    public SseEmitter subscribeToOrder(UUID orderId) {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);
        orderEmitters.put(orderId, emitter);

        emitter.onCompletion(() -> orderEmitters.remove(orderId));
        emitter.onTimeout(() -> orderEmitters.remove(orderId));
        emitter.onError(e -> orderEmitters.remove(orderId));

        log.info("New client subscribed to order status {}", orderId);
        return emitter;
    }

    public void emitOrderStatusUpdate(UUID orderId, String status) {
        SseEmitter emitter = orderEmitters.get(orderId);
        if (emitter != null) {
            try {
                emitter.send(SseEmitter.event().name("order-status-update").data(Map.of("status", status)));
            } catch (IOException e) {
                log.error("Failed to send order status update for order {}: {}", orderId, e.getMessage());
                orderEmitters.remove(orderId);
            }
        }
    }

    // --- Private Helpers ---

    private void sendToEventChannel(UUID eventId, String eventName, Object data) {
        List<SseEmitter> emitters = eventEmitters.get(eventId);
        if (emitters == null || emitters.isEmpty()) {
            return;
        }

        String jsonData;
        try {
            jsonData = objectMapper.writeValueAsString(data);
        } catch (JsonProcessingException e) {
            log.error("Error serializing SSE data for event {}: {}", eventId, e.getMessage());
            return;
        }

        log.debug("Sending SSE event '{}' to {} subscribers for event {}", eventName, emitters.size(), eventId);
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().name(eventName).data(jsonData));
            } catch (IOException e) {
                log.warn("Failed to send SSE to a client for event {}. Removing emitter.", eventId);
                emitters.remove(emitter);
            }
        }
    }
}
