
package com.example.reservas.service;

import com.example.reservas.exception.ReservationConflictException;
import com.example.reservas.exception.ResourceNotFoundException;
import com.example.reservas.model.*;
import com.example.reservas.repository.ReservationRepository;
import com.example.reservas.repository.RoomRepository;
import com.example.reservas.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@SuppressWarnings("null")
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;

    public ReservationService(ReservationRepository reservationRepository, RoomRepository roomRepository, UserRepository userRepository) {
        this.reservationRepository = reservationRepository;
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Reservation createReservation(Long userId, Long roomId, Instant startTime, Instant endTime) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        // Check for overlapping reservations
        List<Reservation> overlapping = reservationRepository.findOverlappingReservations(roomId, startTime, endTime);
        if (!overlapping.isEmpty()) {
            throw new ReservationConflictException("The room is already booked for the selected time.");
        }

        Reservation reservation = new Reservation();
        reservation.setUser(user);
        reservation.setRoom(room);
        reservation.setStartTime(startTime);
        reservation.setEndTime(endTime);
        reservation.setStatus(ReservationStatus.CONFIRMED);

        return reservationRepository.save(reservation);
    }

    public List<Reservation> getReservationsForUser(Long userId) {
        return reservationRepository.findByUserIdAndStatusIn(userId, List.of(ReservationStatus.CONFIRMED, ReservationStatus.PENDING));
    }

    @Transactional
    public Reservation cancelReservation(Long reservationId, Long userId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));

        if (!reservation.getUser().getId().equals(userId)) {
            // Or throw an AccessDeniedException
            throw new ResourceNotFoundException("Reservation not found for this user");
        }

        reservation.setStatus(ReservationStatus.CANCELLED);
        return reservationRepository.save(reservation);
    }
    
    public List<Reservation> getReservationsForRoomByDay(Long roomId, Instant day) {
        Instant startOfDay = day.truncatedTo(java.time.temporal.ChronoUnit.DAYS);
        Instant endOfDay = startOfDay.plus(1, java.time.temporal.ChronoUnit.DAYS);
        return reservationRepository.findByRoomIdAndStartTimeBetweenAndStatusNot(roomId, startOfDay, endOfDay, ReservationStatus.CANCELLED);
    }
}
