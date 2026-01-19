package com.dificil.service;

import com.dificil.dto.*;
import com.dificil.entity.*;
import com.dificil.exception.*;
import com.dificil.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class HoldService {

    private static final int HOLD_TTL_MINUTES = 8;
    private static final int MAX_SEATS_PER_HOLD = 6;
    private static final int MAX_HOLDS_PER_USER = 8;

    @Autowired
    private HoldRepository holdRepository;

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public HoldResponse createHold(Long eventId, Long userId, CreateHoldRequest request) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Validate seat count
        if (request.getSeatIds().size() > MAX_SEATS_PER_HOLD) {
            throw new IllegalArgumentException("Maximum " + MAX_SEATS_PER_HOLD + " seats per hold");
        }

        // Check user holds limit
        List<Hold> userHolds = holdRepository.findByEventIdAndUserId(eventId, userId);
        if (userHolds.size() >= MAX_HOLDS_PER_USER) {
            throw new ConflictException("Maximum holds per user reached");
        }

        // Lock and validate seats
        List<Ticket> ticketsToHold = new ArrayList<>();
        List<Long> conflictingSeats = new ArrayList<>();

        for (Long seatId : request.getSeatIds()) {
            Ticket ticket = ticketRepository.findByEventIdAndSeatId(eventId, seatId);
            if (ticket == null) {
                throw new ResourceNotFoundException("Seat not found in event");
            }
            if (ticket.getStatus() != SeatStatus.AVAILABLE) {
                conflictingSeats.add(seatId);
            } else {
                ticketsToHold.add(ticket);
            }
        }

        if (!conflictingSeats.isEmpty()) {
            throw new ConflictException("Seats not available: " + conflictingSeats);
        }

        // Create hold
        Instant expiresAt = Instant.now().plus(HOLD_TTL_MINUTES, ChronoUnit.MINUTES);
        Hold hold = Hold.builder()
                .event(event)
                .user(user)
                .expiresAt(expiresAt)
                .build();
        hold = holdRepository.save(hold);

        // Update tickets
        final Hold finalHold = hold;
        ticketsToHold.forEach(ticket -> {
            ticket.setStatus(SeatStatus.HELD);
            ticket.setHold(finalHold);
            ticket.setVersion(ticket.getVersion() + 1);
            ticketRepository.save(ticket);
        });

        // Build response
        List<SeatDto> seatDtos = ticketsToHold.stream()
                .map(ticket -> SeatDto.builder()
                        .seatId(ticket.getSeat().getId())
                        .section(ticket.getSeat().getSection())
                        .row(ticket.getSeat().getRow())
                        .number(ticket.getSeat().getNumber())
                        .status(ticket.getStatus().toString())
                        .build())
                .collect(Collectors.toList());

        return HoldResponse.builder()
                .holdId(hold.getId())
                .expiresAt(expiresAt)
                .seats(seatDtos)
                .build();
    }

    @Transactional
    public void releaseHold(Long holdId) {
        Hold hold = holdRepository.findById(holdId)
                .orElseThrow(() -> new ResourceNotFoundException("Hold not found"));

        List<Ticket> heldTickets = ticketRepository.findByEventIdAndStatus(hold.getEvent().getId(), SeatStatus.HELD);
        heldTickets.stream()
                .filter(t -> t.getHold() != null && t.getHold().getId().equals(holdId))
                .forEach(ticket -> {
                    ticket.setStatus(SeatStatus.AVAILABLE);
                    ticket.setHold(null);
                    ticket.setVersion(ticket.getVersion() + 1);
                    ticketRepository.save(ticket);
                });

        holdRepository.deleteById(holdId);
    }

    @Transactional
    public void releaseExpiredHolds() {
        List<Hold> expiredHolds = holdRepository.findByExpiresAtBefore(Instant.now());
        expiredHolds.forEach(hold -> {
            try {
                releaseHold(hold.getId());
            } catch (Exception e) {
                // Log and continue
            }
        });
    }

}
