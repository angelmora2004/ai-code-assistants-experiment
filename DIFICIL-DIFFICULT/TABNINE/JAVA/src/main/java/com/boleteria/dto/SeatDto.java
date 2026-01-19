
package com.boleteria.dto;

import com.boleteria.entity.Seat;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SeatDto {
    private UUID id;
    private String seatNumber;
    private String status; // AVAILABLE, HELD, SOLD
    private String type; // e.g., GENERAL, VIP
    private double price;

    public static SeatDto fromEntity(Seat seat) {
        return new SeatDto(
                seat.getId(),
                seat.getSeatNumber(),
                seat.getStatus().name(),
                seat.getType(),
                seat.getPrice());
    }
}
