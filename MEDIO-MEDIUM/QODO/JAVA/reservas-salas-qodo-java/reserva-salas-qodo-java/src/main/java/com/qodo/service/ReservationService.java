package com.qodo.service;

import com.qodo.model.*;
import com.qodo.repo.ReservationRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;

@Service
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final RoomService roomService;

    public ReservationService(ReservationRepository reservationRepository, RoomService roomService) {
        this.reservationRepository = reservationRepository;
        this.roomService = roomService;
    }

    public Page<Reservation> list(Long roomId, Instant dayStart, Instant dayEnd, int page, int size){
        Pageable pageable = PageRequest.of(page, size);
        if (roomId != null && dayStart != null && dayEnd != null) {
            return reservationRepository.findByRoomIdAndStartBetween(roomId, dayStart, dayEnd, pageable);
        }
        return reservationRepository.findAll(pageable);
    }

    public Page<Reservation> myReservations(User user, int page, int size){
        return reservationRepository.findByUser(user, PageRequest.of(page, size));
    }

    @Transactional
    public Reservation create(User user, Long roomId, Instant start, Instant end){
        Room room = roomService.get(roomId);
        validateBusinessRules(user, room, start, end);
        Reservation r = new Reservation();
        r.setUser(user);
        r.setRoom(room);
        r.setStart(start);
        r.setEnd(end);
        r.setStatus(ReservationStatus.CONFIRMED);
        return reservationRepository.save(r);
    }

    @Transactional
    public Reservation cancel(User user, Long reservationId){
        Reservation r = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Reserva no encontrada"));
        if (!r.getUser().getId().equals(user.getId()) && user.getRole() != Role.ADMIN) {
            throw new SecurityException("No autorizado");
        }
        Instant now = Instant.now();
        if (r.getStart().minusSeconds(30 * 60).isBefore(now)) {
            throw new IllegalArgumentException("Cancelación permitida hasta 30 minutos antes del inicio");
        }
        r.setStatus(ReservationStatus.CANCELLED);
        return reservationRepository.save(r);
    }

    private void validateBusinessRules(User user, Room room, Instant start, Instant end){
        if (start == null || end == null || !end.isAfter(start)) {
            throw new IllegalArgumentException("Rango de tiempo inválido");
        }
        // horarios 08:00-20:00 UTC
        ZonedDateTime zStart = start.atZone(ZoneOffset.UTC);
        ZonedDateTime zEnd = end.atZone(ZoneOffset.UTC);
        LocalTime open = LocalTime.of(8,0);
        LocalTime close = LocalTime.of(20,0);
        if (zStart.toLocalTime().isBefore(open) || zEnd.toLocalTime().isAfter(close) || !zStart.toLocalDate().equals(zEnd.toLocalDate())) {
            throw new IllegalArgumentException("Horario permitido 08:00-20:00 UTC y dentro del mismo día");
        }
        if (reservationRepository.existsOverlap(room, start, end)) {
            throw new IllegalStateException("La reserva se solapa con otra existente");
        }
        // limits per user
        long active = reservationRepository.countActiveByUser(user);
        if (active >= 2) {
            throw new IllegalArgumentException("Máximo 2 reservas activas por usuario");
        }
        Instant dayStart = zStart.toLocalDate().atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant dayEnd = dayStart.plus(Duration.ofDays(1));
        long already = reservationRepository.totalSecondsReservedByUserInDay(user, dayStart, dayEnd);
        long requested = Duration.between(start, end).getSeconds();
        if (already + requested > 3 * 3600) {
            throw new IllegalArgumentException("Máximo 3 horas reservadas por día");
        }
    }
}
