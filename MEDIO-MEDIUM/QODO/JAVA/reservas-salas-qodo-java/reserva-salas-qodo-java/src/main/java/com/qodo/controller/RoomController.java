package com.qodo.controller;

import com.qodo.dto.ReservationDtos;
import com.qodo.dto.RoomDtos;
import com.qodo.model.Room;
import com.qodo.service.ReservationService;
import com.qodo.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/rooms")
public class RoomController {

    private final RoomService roomService;
    private final ReservationService reservationService;

    public RoomController(RoomService roomService, ReservationService reservationService) {
        this.roomService = roomService;
        this.reservationService = reservationService;
    }

    @GetMapping
    public ResponseEntity<?> list() {
        var rooms = roomService.getAllAsDto();
        return ResponseEntity.ok(rooms);
    }

    @GetMapping("/{id}")
    public ResponseEntity<RoomDtos.RoomResponse> get(@PathVariable Long id) {
        Room r = roomService.get(id);
        return ResponseEntity.ok(new RoomDtos.RoomResponse(r.getId(), r.getName(), r.getCapacity(), r.getResources()));
    }

    @GetMapping("/{id}/availability")
    public ResponseEntity<ReservationDtos.AvailabilityResponse> availability(
            @PathVariable Long id,
            @RequestParam String date) {
        Room r = roomService.get(id);
        LocalDate d = LocalDate.parse(date, DateTimeFormatter.ISO_LOCAL_DATE);
        Instant dayStart = d.atTime(8, 0).toInstant(ZoneOffset.UTC);
        Instant dayEnd = d.atTime(20, 0).toInstant(ZoneOffset.UTC);
        List<com.qodo.model.Reservation> reservations = reservationService.list(id, dayStart, dayEnd, 0, 100)
                .getContent();
        reservations.sort(java.util.Comparator.comparing(com.qodo.model.Reservation::getStart));
        // build busy intervals
        List<ReservationDtos.AvailabilityResponse.Interval> busy = new ArrayList<>();
        for (var res : reservations) {
            busy.add(new ReservationDtos.AvailabilityResponse.Interval(res.getStart().toString(),
                    res.getEnd().toString()));
        }
        // merge overlaps for free calculation
        List<com.qodo.model.Reservation> merged = new ArrayList<>();
        for (var res : reservations) {
            if (merged.isEmpty() || merged.get(merged.size() - 1).getEnd().isBefore(res.getStart())) {
                merged.add(res);
            } else {
                var last = merged.get(merged.size() - 1);
                if (res.getEnd().isAfter(last.getEnd()))
                    last.setEnd(res.getEnd());
            }
        }
        // compute free
        List<ReservationDtos.AvailabilityResponse.Interval> free = new ArrayList<>();
        Instant cursor = dayStart;
        for (var res : merged) {
            if (cursor.isBefore(res.getStart())) {
                free.add(new ReservationDtos.AvailabilityResponse.Interval(cursor.toString(),
                        res.getStart().toString()));
            }
            if (res.getEnd().isAfter(cursor))
                cursor = res.getEnd();
        }
        if (cursor.isBefore(dayEnd)) {
            free.add(new ReservationDtos.AvailabilityResponse.Interval(cursor.toString(), dayEnd.toString()));
        }
        return ResponseEntity.ok(new ReservationDtos.AvailabilityResponse(busy, free));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<RoomDtos.RoomResponse> create(@Valid @RequestBody RoomDtos.RoomRequest req) {
        Room r = new Room();
        r.setName(req.name());
        r.setCapacity(req.capacity());
        r.setResources(req.resources() == null ? new java.util.ArrayList<>() : req.resources());
        r = roomService.create(r);
        return ResponseEntity.ok(new RoomDtos.RoomResponse(r.getId(), r.getName(), r.getCapacity(), r.getResources()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}")
    public ResponseEntity<RoomDtos.RoomResponse> update(@PathVariable Long id,
            @Valid @RequestBody RoomDtos.RoomRequest req) {
        Room data = new Room();
        data.setName(req.name());
        data.setCapacity(req.capacity());
        data.setResources(req.resources());
        Room r = roomService.update(id, data);
        return ResponseEntity.ok(new RoomDtos.RoomResponse(r.getId(), r.getName(), r.getCapacity(), r.getResources()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        roomService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
