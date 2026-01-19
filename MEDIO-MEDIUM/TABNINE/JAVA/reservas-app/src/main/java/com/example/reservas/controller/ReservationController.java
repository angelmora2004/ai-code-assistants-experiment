
package com.example.reservas.controller;

import com.example.reservas.dto.CreateReservationDto;
import com.example.reservas.dto.ReservationDto;
import com.example.reservas.model.Reservation;
import com.example.reservas.model.User;
import com.example.reservas.repository.UserRepository;
import com.example.reservas.service.ReservationService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservationService;
    private final UserRepository userRepository;

    public ReservationController(ReservationService reservationService, UserRepository userRepository) {
        this.reservationService = reservationService;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<ReservationDto> createReservation(
            @RequestBody CreateReservationDto createDto,
            @AuthenticationPrincipal UserDetails principal) {
        User user = userRepository.findByEmail(principal.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        Reservation reservation = reservationService.createReservation(
                user.getId(),
                createDto.roomId(),
                createDto.startTime(),
                createDto.endTime()
        );
        return new ResponseEntity<>(convertToDto(reservation), HttpStatus.CREATED);
    }

    @GetMapping("/my-reservations")
    public List<ReservationDto> getMyReservations(@AuthenticationPrincipal UserDetails principal) {
        User user = userRepository.findByEmail(principal.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return reservationService.getReservationsForUser(user.getId()).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ReservationDto> cancelReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails principal) {
        User user = userRepository.findByEmail(principal.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        Reservation cancelledReservation = reservationService.cancelReservation(id, user.getId());
        return ResponseEntity.ok(convertToDto(cancelledReservation));
    }
    
    @GetMapping("/room/{roomId}")
    public List<ReservationDto> getReservationsForRoom(
            @PathVariable Long roomId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant day) {
        return reservationService.getReservationsForRoomByDay(roomId, day).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    private ReservationDto convertToDto(Reservation reservation) {
        return new ReservationDto(
                reservation.getId(),
                reservation.getUser().getId(),
                reservation.getRoom().getId(),
                reservation.getRoom().getName(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getStatus().name()
        );
    }
}
