package com.dificil.service;

import com.dificil.dto.*;
import com.dificil.entity.*;
import com.dificil.exception.ResourceNotFoundException;
import com.dificil.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class EventService {

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private TicketRepository ticketRepository;

    public List<EventDto> getAllEvents() {
        return eventRepository.findAll().stream()
                .map(this::toEventDto)
                .collect(Collectors.toList());
    }

    public EventDto getEventById(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        return toEventDto(event);
    }

    public EventDto createEvent(Event event) {
        return toEventDto(eventRepository.save(event));
    }

    public EventDto updateEvent(Long eventId, Event updatedEvent) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        event.setName(updatedEvent.getName());
        event.setStartAt(updatedEvent.getStartAt());
        event.setStatus(updatedEvent.getStatus());
        event.setHighDemand(updatedEvent.getHighDemand());

        return toEventDto(eventRepository.save(event));
    }

    public void deleteEvent(Long eventId) {
        eventRepository.deleteById(eventId);
    }

    public EventDto toEventDto(Event event) {
        List<Ticket> allTickets = ticketRepository.findByEventId(event.getId());
        long availableCount = allTickets.stream()
                .filter(t -> t.getStatus() == SeatStatus.AVAILABLE)
                .count();
        long heldCount = allTickets.stream()
                .filter(t -> t.getStatus() == SeatStatus.HELD)
                .count();
        long soldCount = allTickets.stream()
                .filter(t -> t.getStatus() == SeatStatus.SOLD)
                .count();

        // Convert tickets to SeatDtos
        List<SeatDto> seatDtos = allTickets.stream()
                .map(ticket -> SeatDto.builder()
                        .seatId(ticket.getSeat().getId())
                        .section(ticket.getSeat().getSection())
                        .row(ticket.getSeat().getRow())
                        .number(ticket.getSeat().getNumber())
                        .status(ticket.getStatus().toString())
                        .build())
                .collect(Collectors.toList());

        return EventDto.builder()
                .eventId(event.getId())
                .name(event.getName())
                .startAt(event.getStartAt())
                .status(event.getStatus().toString())
                .highDemand(event.getHighDemand())
                .venueId(event.getVenue().getId())
                .totalSeats(allTickets.size())
                .availableSeats((int) availableCount)
                .heldSeats((int) heldCount)
                .soldSeats((int) soldCount)
                .seats(seatDtos)
                .build();
    }

}
