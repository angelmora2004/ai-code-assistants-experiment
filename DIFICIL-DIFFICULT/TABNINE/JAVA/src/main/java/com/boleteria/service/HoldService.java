
package com.boleteria.service;

import com.boleteria.entity.*;
import com.boleteria.exception.ConflictException;
import com.boleteria.exception.NotFoundException;
import com.boleteria.repository.EventRepository;
import com.boleteria.repository.HoldRepository;
import com.boleteria.repository.SeatRepository;
import com.boleteria.repository.SeatStatusRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class HoldService {

    private final HoldRepository holdRepository;
    private final SeatStatusRepository seatStatusRepository;
    private final EventRepository eventRepository;
    private final SeatRepository seatRepository;
    private final SseService sseService;

    @Value("${app.holds.ttl-minutes}")
    private long holdTtlMinutes;

    @Transactional
    public Hold createHold(UUID eventId, List<UUID> seatIds, User user) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new NotFoundException("Event not found"));

        if (seatIds.size() > 6) {
            throw new ConflictException("Cannot hold more than 6 seats at a time.");
        }
        long userHeldSeats = seatStatusRepository.countByUserAndEventAndStatus(user.getId(), eventId,
                SeatStatus.SeatStatusValue.HELD);
        if (userHeldSeats + seatIds.size() > 8) {
            throw new ConflictException("Cannot hold more than 8 seats in total for this event.");
        }

        List<SeatStatus> availableSeats = seatStatusRepository.findAvailableSeatsForUpdate(eventId, seatIds);

        if (availableSeats.size() != seatIds.size()) {
            List<UUID> availableSeatIds = availableSeats.stream()
                    .map(SeatStatus::getSeatId)
                    .collect(Collectors.toList());
            List<UUID> unavailableSeats = seatIds.stream()
                    .filter(seatId -> !availableSeatIds.contains(seatId))
                    .collect(Collectors.toList());
            throw new ConflictException("Some seats are not available: " + unavailableSeats);
        }

        Instant expiresAt = Instant.now().plus(holdTtlMinutes, ChronoUnit.MINUTES);
        Hold hold = Hold.builder()
                .id(UUID.randomUUID())
                .eventId(eventId)
                .userId(user.getId())
                .expiresAt(expiresAt)
                .createdAt(Instant.now())
                .build();

        holdRepository.save(hold);

        availableSeats.forEach(seatStatus -> {
            seatStatus.setStatus(SeatStatus.SeatStatusValue.HELD);
            seatStatus.setHoldId(hold.getId());
            seatStatusRepository.save(seatStatus);
        });

        sseService.emitSeatHeld(eventId, seatIds);

        log.info("Hold created successfully for user {} on event {}, with seats {}", user.getId(), eventId, seatIds);
        return hold;
    }

    @Transactional
    public void releaseHold(UUID holdId) {
        Hold hold = holdRepository.findById(holdId)
                .orElseThrow(() -> new NotFoundException("Hold not found"));

        List<SeatStatus> seatStatuses = seatStatusRepository.findByHoldId(holdId);
        seatStatuses.forEach(seatStatus -> {
            seatStatus.setStatus(SeatStatus.SeatStatusValue.AVAILABLE);
            seatStatus.setHoldId(null);
            seatStatusRepository.save(seatStatus);
        });

        holdRepository.deleteById(holdId);

        sseService.emitSeatReleased(hold.getEventId(),
                seatStatuses.stream().map(SeatStatus::getSeatId).collect(Collectors.toList()));

        log.info("Hold {} released successfully", holdId);
    }

    public void expireHold(UUID holdId) {
        Hold hold = holdRepository.findById(holdId)
                .orElse(null);

        if (hold == null) {
            log.warn("Attempted to expire a hold that no longer exists: {}", holdId);
            return;
        }

        List<SeatStatus> seatStatuses = seatStatusRepository.findByHoldId(holdId);
        Instant now = Instant.now();

        seatStatuses.forEach(seatStatus -> {
            if (seatStatus.getStatus() == SeatStatus.SeatStatusValue.HELD) {
                seatStatus.setStatus(SeatStatus.SeatStatusValue.AVAILABLE);
                seatStatus.setHoldId(null);
                seatStatus.setExpiresAt(null);
                seatStatusRepository.save(seatStatus);
            }
        });

        holdRepository.delete(hold);

        List<UUID> releasedSeatIds = seatStatuses.stream()
                .map(ss -> ss.getSeatId())
                .collect(Collectors.toList());
        sseService.emitSeatReleased(hold.getEventId(), releasedSeatIds);

        log.info("Hold {} expired and seats released", holdId);
    }
}
