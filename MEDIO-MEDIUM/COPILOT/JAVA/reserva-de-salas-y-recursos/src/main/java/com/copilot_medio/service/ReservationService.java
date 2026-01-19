package com.copilot_medio.service;

import com.copilot_medio.dto.CreateReservationRequest;
import com.copilot_medio.dto.TimeSlot;
import com.copilot_medio.model.Reservation;
import com.copilot_medio.repository.ReservationRepository;
import com.copilot_medio.repository.RoomRepository;

import java.time.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class ReservationService {
    private final ReservationRepository reservationRepository;
    private final RoomRepository roomRepository;

    private static final int START_HOUR = 8;
    private static final int END_HOUR = 20;
    private static final int MAX_ACTIVE_RESERVATIONS = 2;
    private static final long MAX_HOURS_PER_DAY = 3;
    private static final long CANCELLATION_DEADLINE_MINUTES = 30;

    public ReservationService(ReservationRepository reservationRepository, RoomRepository roomRepository) {
        this.reservationRepository = reservationRepository;
        this.roomRepository = roomRepository;
    }

    public List<Reservation> getAllReservations(Long roomId, LocalDate date, int page, int size) {
        if (page < 0 || size <= 0) {
            throw new IllegalArgumentException("Invalid pagination parameters");
        }
        return reservationRepository.findAll(roomId, date, page, size);
    }

    public List<Reservation> getMyReservations(Long userId) {
        return reservationRepository.findByUserId(userId);
    }

    public Optional<Reservation> getReservationById(Long id) {
        return reservationRepository.findById(id);
    }

    public Reservation createReservation(CreateReservationRequest request, Long userId) {
        // Validate input
        if (request.getRoomId() == null) {
            throw new IllegalArgumentException("Room ID is required");
        }
        if (request.getStart() == null || request.getEnd() == null) {
            throw new IllegalArgumentException("Start and end times are required");
        }
        if (request.getStart().isAfter(request.getEnd()) || request.getStart().equals(request.getEnd())) {
            throw new IllegalArgumentException("End time must be after start time");
        }

        // Check if room exists
        if (roomRepository.findById(request.getRoomId()).isEmpty()) {
            throw new IllegalArgumentException("Room not found");
        }

        // Validate time range (8:00-20:00 UTC)
        validateTimeRange(request.getStart(), request.getEnd());

        // Check for overlapping reservations
        List<Reservation> overlapping = reservationRepository.findOverlapping(
                request.getRoomId(), request.getStart(), request.getEnd());
        if (!overlapping.isEmpty()) {
            throw new ConflictException("Reservation conflicts with existing reservation");
        }

        // Check user limits
        validateUserLimits(userId, request.getStart(), request.getEnd());

        // Create reservation
        Reservation reservation = new Reservation();
        reservation.setRoomId(request.getRoomId());
        reservation.setUserId(userId);
        reservation.setStart(request.getStart());
        reservation.setEnd(request.getEnd());
        reservation.setStatus(Reservation.Status.CONFIRMED);
        reservation.setCreatedAt(Instant.now());

        return reservationRepository.save(reservation);
    }

    public Reservation cancelReservation(Long id, Long userId) {
        Optional<Reservation> reservationOpt = reservationRepository.findById(id);
        if (reservationOpt.isEmpty()) {
            throw new IllegalArgumentException("Reservation not found");
        }

        Reservation reservation = reservationOpt.get();

        // Check ownership
        if (!reservation.getUserId().equals(userId)) {
            throw new ForbiddenException("You can only cancel your own reservations");
        }

        // Check if already cancelled
        if (reservation.getStatus() == Reservation.Status.CANCELLED) {
            throw new IllegalArgumentException("Reservation is already cancelled");
        }

        // Check cancellation deadline (30 minutes before start)
        Instant deadline = reservation.getStart().minus(Duration.ofMinutes(CANCELLATION_DEADLINE_MINUTES));
        if (Instant.now().isAfter(deadline)) {
            throw new IllegalArgumentException("Cannot cancel reservation less than 30 minutes before start time");
        }

        reservation.setStatus(Reservation.Status.CANCELLED);
        return reservationRepository.save(reservation);
    }

    public List<TimeSlot> getAvailability(Long roomId, LocalDate date) {
        if (roomRepository.findById(roomId).isEmpty()) {
            throw new IllegalArgumentException("Room not found");
        }

        List<Reservation> reservations = reservationRepository.findByRoomAndDate(roomId, date);

        // Define working hours in UTC
        Instant dayStart = date.atTime(START_HOUR, 0).toInstant(ZoneOffset.UTC);
        Instant dayEnd = date.atTime(END_HOUR, 0).toInstant(ZoneOffset.UTC);

        List<TimeSlot> slots = new ArrayList<>();

        Instant current = dayStart;
        for (Reservation reservation : reservations) {
            // Add free slot before reservation
            if (current.isBefore(reservation.getStart())) {
                slots.add(new TimeSlot(current, reservation.getStart(), "free"));
            }
            // Add occupied slot
            slots.add(new TimeSlot(reservation.getStart(), reservation.getEnd(), "occupied"));
            current = reservation.getEnd();
        }

        // Add final free slot if any
        if (current.isBefore(dayEnd)) {
            slots.add(new TimeSlot(current, dayEnd, "free"));
        }

        return slots;
    }

    private void validateTimeRange(Instant start, Instant end) {
        ZonedDateTime startUTC = start.atZone(ZoneOffset.UTC);
        ZonedDateTime endUTC = end.atZone(ZoneOffset.UTC);

        // Check if both times are on the same day
        if (!startUTC.toLocalDate().equals(endUTC.toLocalDate())) {
            throw new IllegalArgumentException("Reservation must be within the same day");
        }

        int startHour = startUTC.getHour();
        int endHour = endUTC.getHour();
        int endMinute = endUTC.getMinute();

        // Check if within allowed hours (8:00-20:00)
        if (startHour < START_HOUR || startHour >= END_HOUR) {
            throw new IllegalArgumentException("Reservations are only allowed between 08:00 and 20:00 UTC");
        }
        if (endHour > END_HOUR || (endHour == END_HOUR && endMinute > 0)) {
            throw new IllegalArgumentException("Reservations are only allowed between 08:00 and 20:00 UTC");
        }
    }

    private void validateUserLimits(Long userId, Instant start, Instant end) {
        // Check max active reservations
        int activeCount = reservationRepository.countActiveReservationsByUser(userId);
        if (activeCount >= MAX_ACTIVE_RESERVATIONS) {
            throw new IllegalArgumentException("User has reached maximum of " + MAX_ACTIVE_RESERVATIONS + " active reservations");
        }

        // Check max hours per day
        LocalDate reservationDate = start.atZone(ZoneOffset.UTC).toLocalDate();
        long existingHours = reservationRepository.getTotalHoursReservedByUserOnDate(userId, reservationDate);
        long requestedHours = Duration.between(start, end).toHours();

        if (existingHours + requestedHours > MAX_HOURS_PER_DAY) {
            throw new IllegalArgumentException("User has exceeded maximum of " + MAX_HOURS_PER_DAY + " hours per day");
        }
    }

    public static class ConflictException extends RuntimeException {
        public ConflictException(String message) {
            super(message);
        }
    }

    public static class ForbiddenException extends RuntimeException {
        public ForbiddenException(String message) {
            super(message);
        }
    }
}
