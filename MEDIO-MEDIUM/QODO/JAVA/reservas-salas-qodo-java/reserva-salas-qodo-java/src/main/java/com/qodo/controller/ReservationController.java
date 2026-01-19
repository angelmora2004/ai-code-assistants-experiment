package com.qodo.controller;

import com.qodo.dto.ReservationDtos;
import com.qodo.model.User;
import com.qodo.service.ReservationService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.*;
import java.time.format.DateTimeFormatter;

@RestController
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @PostMapping("/reservations")
    public ResponseEntity<ReservationDtos.ReservationResponse> create(@AuthenticationPrincipal User user,
                                                                      @Valid @RequestBody ReservationDtos.CreateReservationRequest req){
        var res = reservationService.create(user, req.roomId(), req.start(), req.end());
        return ResponseEntity.ok(new ReservationDtos.ReservationResponse(res.getId(), res.getRoom().getId(), res.getUser().getId(), res.getStart(), res.getEnd(), res.getStatus()));
    }

    @GetMapping("/reservations")
    public ResponseEntity<Page<ReservationDtos.ReservationResponse>> list(@RequestParam(required = false) Long roomId,
                                                                          @RequestParam(required = false) String date,
                                                                          @RequestParam(defaultValue = "0") int page,
                                                                          @RequestParam(defaultValue = "10") int size){
        Instant dayStart = null, dayEnd = null;
        if (date != null){
            var d = java.time.LocalDate.parse(date, DateTimeFormatter.ISO_LOCAL_DATE);
            dayStart = d.atStartOfDay(ZoneOffset.UTC).toInstant();
            dayEnd = dayStart.plus(Duration.ofDays(1));
        }
        var list = reservationService.list(roomId, dayStart, dayEnd, page, size)
                .map(r -> new ReservationDtos.ReservationResponse(r.getId(), r.getRoom().getId(), r.getUser().getId(), r.getStart(), r.getEnd(), r.getStatus()));
        return ResponseEntity.ok(list);
    }

    @GetMapping("/my/reservations")
    public ResponseEntity<Page<ReservationDtos.ReservationResponse>> my(@AuthenticationPrincipal User user,
                                                                        @RequestParam(defaultValue = "0") int page,
                                                                        @RequestParam(defaultValue = "10") int size){
        var list = reservationService.myReservations(user, page, size)
                .map(r -> new ReservationDtos.ReservationResponse(r.getId(), r.getRoom().getId(), r.getUser().getId(), r.getStart(), r.getEnd(), r.getStatus()));
        return ResponseEntity.ok(list);
    }

    @PatchMapping("/reservations/{id}/cancel")
    public ResponseEntity<ReservationDtos.ReservationResponse> cancel(@AuthenticationPrincipal User user,
                                                                      @PathVariable Long id){
        var r = reservationService.cancel(user, id);
        return ResponseEntity.ok(new ReservationDtos.ReservationResponse(r.getId(), r.getRoom().getId(), r.getUser().getId(), r.getStart(), r.getEnd(), r.getStatus()));
    }
}
