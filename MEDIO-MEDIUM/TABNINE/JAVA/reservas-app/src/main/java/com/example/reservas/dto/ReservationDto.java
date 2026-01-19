
package com.example.reservas.dto;

import java.time.Instant;

public record ReservationDto(
        Long id,
        Long userId,
        Long roomId,
        String roomName,
        Instant startTime,
        Instant endTime,
        String status
) {
}
