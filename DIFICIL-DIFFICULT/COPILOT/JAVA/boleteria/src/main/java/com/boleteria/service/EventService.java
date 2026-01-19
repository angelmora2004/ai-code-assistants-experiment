package com.boleteria.service;

import com.boleteria.model.*;
import com.boleteria.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@SuppressWarnings("null")
@Service
public class EventService {

    private static final Logger logger = LoggerFactory.getLogger(EventService.class);

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private SeatStatusRepository seatStatusRepository;

    @Autowired
    private SeatRepository seatRepository;

    @Autowired
    private PriceTierRepository priceTierRepository;

    @Autowired
    private VenueRepository venueRepository;

    // SSE emitters by eventId
    private final Map<Long, List<SseEmitter>> eventEmitters = new ConcurrentHashMap<>();

    public List<Event> getAllEvents() {
        return eventRepository.findUpcomingEvents(Instant.now());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAllEventsWithDetails() {
        List<Event> events = eventRepository.findAll();
        logger.info("Found {} events in database", events.size());
        if (!events.isEmpty()) {
            logger.info("First event: {}", events.get(0));
        }
        return events.stream().map(this::eventToMap).toList();
    }

    private Map<String, Object> eventToMap(Event event) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", event.getId());
        map.put("name", event.getName());
        map.put("description", event.getDescription());
        map.put("startAt", event.getStartAt());
        map.put("endAt", event.getEndAt());
        map.put("status", event.getStatus().toString());
        map.put("highDemand", event.getHighDemand());
        map.put("totalSeats", event.getTotalSeats());
        map.put("availableSeats", event.getAvailableSeats());

        // Add venue info
        Map<String, Object> venueMap = new HashMap<>();
        venueMap.put("id", event.getVenue().getId());
        venueMap.put("name", event.getVenue().getName());
        venueMap.put("address", event.getVenue().getAddress());
        map.put("venue", venueMap);

        // Get min price from pricing tiers
        List<PriceTier> priceTiers = priceTierRepository.findByEventIdOrderBySection(event.getId());
        if (!priceTiers.isEmpty()) {
            BigDecimal minPrice = priceTiers.stream()
                    .map(PriceTier::getPrice)
                    .min(BigDecimal::compareTo)
                    .orElse(BigDecimal.ZERO);
            map.put("minPrice", minPrice);
        } else {
            map.put("minPrice", null);
        }

        return map;
    }

    public Event getEventById(Long eventId) {
        return eventRepository.findByIdWithVenue(eventId);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getEventByIdWithDetails(Long eventId) {
        Event event = eventRepository.findByIdWithVenue(eventId);
        if (event == null) {
            return null;
        }
        return eventToMap(event);
    }

    public Map<String, Object> getEventWithSeats(Long eventId) {
        Event event = eventRepository.findByIdWithVenue(eventId);
        if (event == null) {
            throw new RuntimeException("Event not found");
        }

        // Get seat statuses
        List<SeatStatus> seatStatuses = seatStatusRepository.findByEventIdWithSeat(eventId);

        // Get pricing information
        List<PriceTier> priceTiers = priceTierRepository.findByEventIdOrderBySection(eventId);
        Map<String, BigDecimal> pricingBySection = new HashMap<>();
        for (PriceTier tier : priceTiers) {
            pricingBySection.put(tier.getSection(), tier.getPrice());
        }

        // Build response
        Map<String, Object> response = new HashMap<>();
        response.put("event", event);
        response.put("seats", buildSeatsMatrix(seatStatuses, pricingBySection));
        response.put("pricing", pricingBySection);
        response.put("availableSeats", event.getAvailableSeats());
        response.put("totalSeats", event.getTotalSeats());

        return response;
    }

    @Transactional
    public Event createEvent(Event event, Map<String, BigDecimal> pricingBySection) {
        // Validate venue exists
        Venue venue = venueRepository.findById(event.getVenue().getId())
                .orElseThrow(() -> new RuntimeException("Venue not found"));

        event.setVenue(venue);

        // Initialize seat counts
        List<Seat> venueSeats = seatRepository.findByVenueIdOrderBySectionAscRowAscNumberAsc(venue.getId());
        event.setTotalSeats(venueSeats.size());
        event.setAvailableSeats(venueSeats.size());

        // Save event
        event = eventRepository.save(event);

        // Create seat statuses for all venue seats
        for (Seat seat : venueSeats) {
            SeatStatus seatStatus = new SeatStatus(event, seat);
            seatStatusRepository.save(seatStatus);
        }

        // Create pricing tiers
        if (pricingBySection != null) {
            for (Map.Entry<String, BigDecimal> entry : pricingBySection.entrySet()) {
                PriceTier priceTier = new PriceTier(event, entry.getKey(), entry.getValue());
                priceTierRepository.save(priceTier);
            }
        }

        logger.info("Created event with id={}, totalSeats={}", event.getId(), event.getTotalSeats());
        return event;
    }

    @Transactional
    public Event updateEvent(Long eventId, Event updatedEvent) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));

        event.setName(updatedEvent.getName());
        event.setDescription(updatedEvent.getDescription());
        event.setStartAt(updatedEvent.getStartAt());
        event.setEndAt(updatedEvent.getEndAt());
        event.setHighDemand(updatedEvent.getHighDemand());

        return eventRepository.save(event);
    }

    @Transactional
    public void markEventAsSoldOut(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));

        event.setStatus(Event.EventStatus.AGOTADO);
        eventRepository.save(event);

        emitEventSoldOut(eventId);
        logger.info("Marked event with id={} as sold out", eventId);
    }

    // SSE Methods
    public SseEmitter subscribeToEventStream(Long eventId) {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);

        // Add emitter to the list for this event
        eventEmitters.computeIfAbsent(eventId, k -> new CopyOnWriteArrayList<>()).add(emitter);

        // Remove emitter when completed or timed out
        emitter.onCompletion(() -> removeEmitter(eventId, emitter));
        emitter.onTimeout(() -> removeEmitter(eventId, emitter));
        emitter.onError((ex) -> removeEmitter(eventId, emitter));

        logger.debug("New SSE subscription for eventId={}, total emitters={}",
                eventId, eventEmitters.get(eventId).size());

        return emitter;
    }

    public void emitSeatHeldEvent(Long eventId, List<Long> seatIds) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "SeatHeld");
        event.put("eventId", eventId);
        event.put("seatIds", seatIds);
        event.put("timestamp", Instant.now());

        sendToEventSubscribers(eventId, event);
    }

    public void emitSeatReleasedEvents(Long eventId, int numSeats) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "SeatReleased");
        event.put("eventId", eventId);
        event.put("numSeats", numSeats);
        event.put("timestamp", Instant.now());

        sendToEventSubscribers(eventId, event);
    }

    public void emitSeatSoldEvent(Long eventId, List<Long> seatIds) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "SeatSold");
        event.put("eventId", eventId);
        event.put("seatIds", seatIds);
        event.put("timestamp", Instant.now());

        sendToEventSubscribers(eventId, event);
    }

    public void emitEventSoldOut(Long eventId) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "EventSoldOut");
        event.put("eventId", eventId);
        event.put("timestamp", Instant.now());

        sendToEventSubscribers(eventId, event);
    }

    private void sendToEventSubscribers(Long eventId, Object data) {
        List<SseEmitter> emitters = eventEmitters.get(eventId);
        if (emitters == null || emitters.isEmpty()) {
            return;
        }

        List<SseEmitter> deadEmitters = new ArrayList<>();

        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event()
                        .name("event-update")
                        .data(data));
            } catch (IOException e) {
                logger.debug("Failed to send SSE event to emitter: {}", e.getMessage());
                deadEmitters.add(emitter);
            }
        }

        // Remove dead emitters
        emitters.removeAll(deadEmitters);
    }

    private void removeEmitter(Long eventId, SseEmitter emitter) {
        List<SseEmitter> emitters = eventEmitters.get(eventId);
        if (emitters != null) {
            emitters.remove(emitter);
            if (emitters.isEmpty()) {
                eventEmitters.remove(eventId);
            }
        }
    }

    private List<Map<String, Object>> buildSeatsMatrix(List<SeatStatus> seatStatuses, Map<String, BigDecimal> pricingBySection) {
        List<Map<String, Object>> seatsData = new ArrayList<>();

        for (SeatStatus seatStatus : seatStatuses) {
            Map<String, Object> seatData = new HashMap<>();
            Seat seat = seatStatus.getSeat();

            seatData.put("id", seat.getId());  // Frontend expects "id"
            seatData.put("seatId", seat.getId());
            seatData.put("section", seat.getSection());
            seatData.put("row", seat.getRow());
            seatData.put("number", seat.getNumber());
            seatData.put("seatNumber", seat.getNumber());  // Frontend expects "seatNumber"
            seatData.put("status", seatStatus.getStatus());
            seatData.put("identifier", seat.getSeatIdentifier());
            
            // Add price for this seat based on its section
            BigDecimal price = pricingBySection.getOrDefault(seat.getSection(), BigDecimal.ZERO);
            seatData.put("currentPrice", price);
            seatData.put("price", price);

            seatsData.add(seatData);
        }

        return seatsData;
    }
}