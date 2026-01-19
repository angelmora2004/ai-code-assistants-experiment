package com.qodo.dto;

import com.qodo.model.ReservationStatus;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public class ReservationDtos {
    public record CreateReservationRequest(@NotNull Long roomId, @NotNull Instant start, @NotNull Instant end) {}
    public record ReservationResponse(Long id, Long roomId, Long userId, Instant start, Instant end, ReservationStatus status) {}
    public record AvailabilityResponse(java.util.List<Interval> busy, java.util.List<Interval> free) {
        public record Interval(String start, String end) {}
    }
}
