package com.boleteria.service;

import com.boleteria.model.Event;
import com.boleteria.model.Seat;
import com.boleteria.model.SeatStatus;
import com.boleteria.model.Venue;
import com.boleteria.repository.EventRepository;
import com.boleteria.repository.SeatRepository;
import com.boleteria.repository.SeatStatusRepository;
import com.boleteria.repository.VenueRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@SuppressWarnings("null")
@Service
public class AdminService {
    
    private static final Logger logger = LoggerFactory.getLogger(AdminService.class);
    
    @Autowired
    private VenueRepository venueRepository;
    
    @Autowired
    private SeatRepository seatRepository;
    
    @Autowired
    private EventRepository eventRepository;
    
    @Autowired
    private EventService eventService;
    
    @Autowired
    private SeatStatusRepository seatStatusRepository;
    
    private final ObjectMapper objectMapper = new ObjectMapper();

    // Venue Management
    public List<Venue> getAllVenues() {
        return venueRepository.findAll();
    }
    
    public Venue getVenueById(Long venueId) {
        return venueRepository.findById(venueId).orElse(null);
    }
    
    @Transactional
    public Venue createVenue(Venue venue, Map<String, Object> layout) {
        try {
            // Store layout as JSON
            if (layout != null) {
                venue.setLayoutJson(objectMapper.writeValueAsString(layout));
            }
            
            venue = venueRepository.save(venue);
            
            // Create seats based on layout
            if (layout != null) {
                createSeatsFromLayout(venue, layout);
            }
            
            logger.info("Created venue with id={}, name={}", venue.getId(), venue.getName());
            return venue;
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Error processing venue layout", e);
        }
    }
    
    @Transactional
    public Venue updateVenue(Long venueId, Venue updatedVenue, Map<String, Object> layout) {
        Venue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new RuntimeException("Venue not found"));
        
        try {
            venue.setName(updatedVenue.getName());
            venue.setAddress(updatedVenue.getAddress());
            venue.setTotalCapacity(updatedVenue.getTotalCapacity());
            
            if (layout != null) {
                venue.setLayoutJson(objectMapper.writeValueAsString(layout));
                
                // Re-create seats if layout changed
                // In production, this should be more careful to preserve existing seat status
                seatRepository.deleteAll(seatRepository.findByVenueIdOrderBySectionAscRowAscNumberAsc(venueId));
                createSeatsFromLayout(venue, layout);
            }
            
            venue = venueRepository.save(venue);
            logger.info("Updated venue with id={}", venueId);
            return venue;
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Error processing venue layout", e);
        }
    }
    
    @Transactional
    public void deleteVenue(Long venueId) {
        Venue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new RuntimeException("Venue not found"));
        
        // Check if venue has any events
        List<Event> events = eventRepository.findByVenueId(venueId);
        if (!events.isEmpty()) {
            throw new RuntimeException("Cannot delete venue with existing events");
        }
        
        venueRepository.delete(venue);
        logger.info("Deleted venue with id={}", venueId);
    }
    
    public List<Map<String, Object>> getVenueSeats(Long venueId) {
        List<Seat> seats = seatRepository.findByVenueIdOrderBySectionAscRowAscNumberAsc(venueId);
        return seats.stream().map(seat -> {
            Map<String, Object> seatMap = new HashMap<>();
            seatMap.put("id", seat.getId());
            seatMap.put("section", seat.getSection());
            seatMap.put("row", seat.getRow());
            seatMap.put("number", seat.getNumber());
            return seatMap;
        }).toList();
    }
    
    // Event Management
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAllEvents() {
        List<Event> events = eventRepository.findAll();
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
        if (event.getVenue() != null) {
            Map<String, Object> venueMap = new HashMap<>();
            venueMap.put("id", event.getVenue().getId());
            venueMap.put("name", event.getVenue().getName());
            map.put("venue", venueMap);
        }
        
        return map;
    }
    
    @Transactional
    public Event createEvent(Event event, Map<String, BigDecimal> pricingBySection) {
        return eventService.createEvent(event, pricingBySection);
    }
    
    @Transactional
    public Event updateEvent(Long eventId, Event updatedEvent) {
        return eventService.updateEvent(eventId, updatedEvent);
    }
    
    @Transactional
    public void deleteEvent(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));
        
        // Check if event has any active holds or orders
        long activeStatuses = seatStatusRepository.countByEventIdAndStatus(eventId, SeatStatus.Status.HELD) +
                             seatStatusRepository.countByEventIdAndStatus(eventId, SeatStatus.Status.SOLD);
        
        if (activeStatuses > 0) {
            throw new RuntimeException("Cannot delete event with active holds or sold seats");
        }
        
        eventRepository.delete(event);
        logger.info("Deleted event with id={}", eventId);
    }
    
    @Transactional
    public void markEventAsSoldOut(Long eventId) {
        eventService.markEventAsSoldOut(eventId);
    }
    
    // Seat Management
    private void createSeatsFromLayout(Venue venue, Map<String, Object> layout) {
        // Example layout structure:
        // {
        //   "sections": {
        //     "VIP": {"rows": 5, "seatsPerRow": 10},
        //     "General": {"rows": 10, "seatsPerRow": 20}
        //   }
        // }
        
        @SuppressWarnings("unchecked")
        Map<String, Object> sections = (Map<String, Object>) layout.get("sections");
        
        if (sections == null) {
            return;
        }
        
        int totalSeats = 0;
        
        for (Map.Entry<String, Object> sectionEntry : sections.entrySet()) {
            String sectionName = sectionEntry.getKey();
            
            @SuppressWarnings("unchecked")
            Map<String, Object> sectionConfig = (Map<String, Object>) sectionEntry.getValue();
            
            int rows = (Integer) sectionConfig.get("rows");
            int seatsPerRow = (Integer) sectionConfig.get("seatsPerRow");
            
            for (int row = 1; row <= rows; row++) {
                for (int seatNum = 1; seatNum <= seatsPerRow; seatNum++) {
                    Seat seat = new Seat(venue, sectionName, String.valueOf(row), String.valueOf(seatNum));
                    seatRepository.save(seat);
                    totalSeats++;
                }
            }
        }
        
        venue.setTotalCapacity(totalSeats);
        venueRepository.save(venue);
        
        logger.info("Created {} seats for venue {}", totalSeats, venue.getName());
    }
}