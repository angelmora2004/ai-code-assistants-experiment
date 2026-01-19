package com.boleteria.service;

import com.boleteria.dto.CreateHoldRequest;
import com.boleteria.dto.HoldResponse;
import com.boleteria.model.*;
import com.boleteria.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@SuppressWarnings("null")
@Service
public class HoldService {

    private static final Logger logger = LoggerFactory.getLogger(HoldService.class);

    @Autowired
    private HoldRepository holdRepository;

    @Autowired
    private SeatStatusRepository seatStatusRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private QueueEntryRepository queueEntryRepository;

    @Autowired
    private PriceTierRepository priceTierRepository;

    @Value("${app.hold.ttl-minutes:8}")
    private int holdTtlMinutes;

    @Value("${app.user.max-seats-per-event:8}")
    private int maxSeatsPerUserPerEvent;

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public HoldResponse createHold(Long eventId, CreateHoldRequest request, User user, String queueToken) {
        logger.info("Creating hold for eventId={}, userId={}, seatIds={}, queueToken={}",
                eventId, user.getId(), request.getSeatIds(), queueToken);

        // Validate event exists and is available
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));

        if (event.getStatus() != Event.EventStatus.EN_VENTA) {
            throw new RuntimeException("Event is not available for purchase");
        }

        // Check if event requires queue token
        if (event.getHighDemand()) {
            validateQueueToken(eventId, user.getId(), queueToken);
        }

        // Validate seat limits
        validateSeatLimits(eventId, user.getId(), request.getSeatIds().size());

        // Get seats and validate they can be held
        List<SeatStatus> seatStatuses = seatStatusRepository.findByEventIdAndSeatIds(eventId, request.getSeatIds());

        if (seatStatuses.size() != request.getSeatIds().size()) {
            throw new RuntimeException("Some seats not found or not available for this event");
        }

        // Check if all seats are available
        List<Long> conflictingSeatIds = new ArrayList<>();
        for (SeatStatus seatStatus : seatStatuses) {
            if (!seatStatus.canBeHeld()) {
                conflictingSeatIds.add(seatStatus.getSeat().getId());
            }
        }

        if (!conflictingSeatIds.isEmpty()) {
            throw new RuntimeException("Conflicting seats: " + conflictingSeatIds.stream()
                    .map(String::valueOf)
                    .collect(Collectors.joining(", ")));
        }

        // Create hold
        Instant expiresAt = Instant.now().plus(holdTtlMinutes, ChronoUnit.MINUTES);
        Hold hold = new Hold(event, user, expiresAt);
        hold = holdRepository.save(hold);

        // Update seat statuses atomically
        try {
            for (SeatStatus seatStatus : seatStatuses) {
                seatStatus.setStatus(SeatStatus.Status.HELD);
                seatStatus.setHold(hold);
                seatStatusRepository.save(seatStatus);
            }
        } catch (OptimisticLockingFailureException e) {
            logger.warn("Optimistic locking failure when creating hold for eventId={}, userId={}", eventId,
                    user.getId());
            throw new RuntimeException("Seats were modified by another transaction. Please try again.");
        }

        // Update event available seats count
        event.setAvailableSeats(event.getAvailableSeats() - request.getSeatIds().size());
        eventRepository.save(event);

        logger.info("Successfully created hold with id={} for eventId={}, userId={}", hold.getId(), eventId,
                user.getId());

        return buildHoldResponse(hold, seatStatuses);
    }

    @Transactional
    public void releaseHold(Long holdId, User user) {
        logger.info("Releasing hold with id={} by userId={}", holdId, user.getId());

        Hold hold = holdRepository.findByIdWithSeats(holdId);
        if (hold == null) {
            throw new RuntimeException("Hold not found");
        }

        // Verify user owns the hold
        if (!hold.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized to release this hold");
        }

        if (!hold.isActive()) {
            throw new RuntimeException("Hold is not active");
        }

        // Release seats
        int releasedSeats = seatStatusRepository.releaseSeatsFromHold(holdId);

        // Update hold
        hold.release("USER_RELEASED");
        holdRepository.save(hold);

        // Update event available seats count
        Event event = hold.getEvent();
        event.setAvailableSeats(event.getAvailableSeats() + releasedSeats);
        eventRepository.save(event);

        logger.info("Successfully released hold with id={}, released {} seats", holdId, releasedSeats);
    }

    public HoldResponse getHold(Long holdId, User user) {
        logger.info("Getting hold with id={} by userId={}", holdId, user.getId());

        Hold hold = holdRepository.findByIdWithSeats(holdId);
        if (hold == null) {
            throw new RuntimeException("Hold not found");
        }

        // Verify user owns the hold or is admin
        if (!hold.getUser().getId().equals(user.getId()) && user.getRole() != User.Role.ADMIN) {
            throw new RuntimeException("Unauthorized to view this hold");
        }

        List<SeatStatus> seatStatuses = seatStatusRepository.findByHoldId(holdId);
        return buildHoldResponse(hold, seatStatuses);
    }

    public List<HoldResponse> getUserActiveHolds(Long userId, Long eventId) {
        List<Hold> holds = holdRepository.findActiveHoldsByUserAndEvent(userId, eventId);

        return holds.stream()
                .filter(Hold::isActive)
                .map(hold -> {
                    List<SeatStatus> seatStatuses = seatStatusRepository.findByHoldId(hold.getId());
                    return buildHoldResponse(hold, seatStatuses);
                })
                .collect(Collectors.toList());
    }

    private void validateQueueToken(Long eventId, Long userId, String queueToken) {
        if (queueToken == null || queueToken.trim().isEmpty()) {
            throw new RuntimeException("Queue token is required for this high-demand event");
        }

        Optional<QueueEntry> queueEntry = queueEntryRepository.findByQueueToken(queueToken);
        if (queueEntry.isEmpty()) {
            throw new RuntimeException("Invalid queue token");
        }

        QueueEntry entry = queueEntry.get();
        if (!entry.getEvent().getId().equals(eventId) || !entry.getUser().getId().equals(userId)) {
            throw new RuntimeException("Queue token is not valid for this user and event");
        }

        if (!entry.isAdmitted() || entry.isExpired()) {
            throw new RuntimeException("Queue token has expired or user not admitted");
        }
    }

    private void validateSeatLimits(Long eventId, Long userId, int requestedSeats) {
        // Check maximum seats per order
        if (requestedSeats > 6) {
            throw new RuntimeException("Maximum 6 seats per order");
        }

        // Check total seats per user per event
        long currentHeldSeats = holdRepository.countHeldSeatsByUserAndEvent(userId, eventId);
        if (currentHeldSeats + requestedSeats > maxSeatsPerUserPerEvent) {
            throw new RuntimeException("Maximum " + maxSeatsPerUserPerEvent + " seats per user per event");
        }
    }

    private HoldResponse buildHoldResponse(Hold hold, List<SeatStatus> seatStatuses) {
        Event event = hold.getEvent();

        // Get pricing for the event
        List<PriceTier> priceTiers = priceTierRepository.findByEventIdOrderByPriceAsc(event.getId());
        java.util.Map<String, java.math.BigDecimal> pricingBySection = priceTiers.stream()
                .collect(Collectors.toMap(PriceTier::getSection, PriceTier::getPrice));

        // Calculate total price
        java.math.BigDecimal totalPrice = java.math.BigDecimal.ZERO;

        List<HoldResponse.SeatInfo> seatInfos = seatStatuses.stream()
                .map(ss -> {
                    java.math.BigDecimal price = pricingBySection.getOrDefault(
                            ss.getSeat().getSection(),
                            java.math.BigDecimal.ZERO);
                    return new HoldResponse.SeatInfo(
                            ss.getSeat().getId(),
                            ss.getSeat().getSection(),
                            ss.getSeat().getRow(),
                            ss.getSeat().getNumber(),
                            price);
                })
                .collect(Collectors.toList());

        // Calculate total
        totalPrice = seatInfos.stream()
                .map(HoldResponse.SeatInfo::getPrice)
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);

        return new HoldResponse(
                hold.getId(),
                event.getId(),
                event.getName(),
                event.getVenue().getName(),
                event.getStartAt(),
                seatInfos,
                totalPrice,
                hold.getExpiresAt(),
                hold.getCreatedAt());
    }
}