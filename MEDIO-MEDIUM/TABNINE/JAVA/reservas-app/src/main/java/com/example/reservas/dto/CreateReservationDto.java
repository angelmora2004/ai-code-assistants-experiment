
package com.example.reservas.dto;

import java.time.Instant;

public record CreateReservationDto(
        Long roomId,
        Instant startTime,
        Instant endTime
) {
}
