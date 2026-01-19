
package com.boleteria.dto;

import com.boleteria.entity.Order;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderDetailDto {
    private UUID id;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime expiresAt;
    private double totalPrice;
    private List<SeatDto> seats;

    public static OrderDetailDto fromEntity(Order order) {
        List<SeatDto> seatDtos = order.getSeats().stream()
                .map(SeatDto::fromEntity)
                .collect(Collectors.toList());

        return new OrderDetailDto(
                order.getId(),
                order.getStatus().name(),
                order.getCreatedAt(),
                order.getExpiresAt(),
                order.getTotalPrice(),
                seatDtos
        );
    }
}
