package com.dificil.service;

import com.dificil.dto.VenueDto;
import com.dificil.entity.*;
import com.dificil.exception.ResourceNotFoundException;
import com.dificil.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class VenueService {

    @Autowired
    private VenueRepository venueRepository;

    @Autowired
    private SeatRepository seatRepository;

    @Autowired
    private TicketRepository ticketRepository;

    public List<VenueDto> getAllVenues() {
        return venueRepository.findAll().stream()
                .map(this::toVenueDto)
                .collect(Collectors.toList());
    }

    public VenueDto getVenueById(Long venueId) {
        Venue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found"));
        return toVenueDto(venue);
    }

    @Transactional
    public VenueDto createVenue(Venue venue) {
        venue = venueRepository.save(venue);
        createSeatsForVenue(venue);
        return toVenueDto(venue);
    }

    public VenueDto updateVenue(Long venueId, Venue updatedVenue) {
        Venue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found"));
        
        venue.setName(updatedVenue.getName());
        venue.setRows(updatedVenue.getRows());
        venue.setColumns(updatedVenue.getColumns());

        return toVenueDto(venueRepository.save(venue));
    }

    public void deleteVenue(Long venueId) {
        venueRepository.deleteById(venueId);
    }

    @Transactional
    public void createSeatsForVenue(Venue venue) {
        String[] sections = {"A", "B", "C", "D"};
        for (String section : sections) {
            for (int row = 1; row <= venue.getRows(); row++) {
                for (int col = 1; col <= venue.getColumns(); col++) {
                    Seat seat = Seat.builder()
                            .venue(venue)
                            .section(section)
                            .row(row)
                            .number(col)
                            .build();
                    seatRepository.save(seat);
                }
            }
        }
    }

    @Transactional
    public void createTicketsForEvent(Event event) {
        List<Seat> seats = seatRepository.findByVenueId(event.getVenue().getId());
        seats.forEach(seat -> {
            Ticket ticket = Ticket.builder()
                    .event(event)
                    .seat(seat)
                    .status(SeatStatus.AVAILABLE)
                    .version(0L)
                    .build();
            ticketRepository.save(ticket);
        });
    }

    private VenueDto toVenueDto(Venue venue) {
        return VenueDto.builder()
                .venueId(venue.getId())
                .name(venue.getName())
                .rows(venue.getRows())
                .columns(venue.getColumns())
                .build();
    }

}
