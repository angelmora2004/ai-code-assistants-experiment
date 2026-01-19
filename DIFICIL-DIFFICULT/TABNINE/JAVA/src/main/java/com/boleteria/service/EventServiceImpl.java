
package com.boleteria.service;

import com.boleteria.dto.EventDetailDto;
import com.boleteria.dto.EventSummaryDto;
import com.boleteria.entity.Event;
import com.boleteria.entity.Seat;
import com.boleteria.exception.ResourceNotFoundException;
import com.boleteria.repository.EventRepository;
import com.boleteria.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EventServiceImpl implements EventService {

    private final EventRepository eventRepository;
    private final SeatRepository seatRepository;

    @Override
    @Transactional(readOnly = true)
    public List<EventSummaryDto> findAllEvents() {
        return eventRepository.findAll().stream()
                .map(EventSummaryDto::fromEntity)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public EventDetailDto findEventDetailsById(UUID eventId) {
        Event event = eventRepository.findByIdWithSeats(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        return EventDetailDto.fromEntity(event);
    }

    @Override
    @Transactional
    public Event createEvent(String name, String description, String location, LocalDateTime date) {
        Event event = new Event();
        event.setName(name);
        event.setDescription(description);
        event.setLocation(location);
        event.setDate(date);
        Event savedEvent = eventRepository.save(event);

        // Crear 100 asientos por defecto (10 filas x 10 columnas)
        List<Seat> seats = new ArrayList<>();
        for (int i = 1; i <= 100; i++) {
            Seat seat = new Seat();
            seat.setEvent(savedEvent);
            seat.setSeatNumber("A" + i);
            seat.setStatus(Seat.SeatStatus.AVAILABLE);
            seat.setType("GENERAL");
            seat.setPrice(50.0);
            seats.add(seat);
        }
        seatRepository.saveAll(seats);

        return savedEvent;
    }

    @Override
    @Transactional
    public Event updateEvent(UUID id, String name, String description, String location, LocalDateTime date) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + id));
        event.setName(name);
        event.setDescription(description);
        event.setLocation(location);
        event.setDate(date);
        return eventRepository.save(event);
    }

    @Override
    @Transactional
    public void deleteEvent(UUID id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + id));
        eventRepository.delete(event);
    }
}
