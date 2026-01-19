
package com.boleteria.dto;

import com.boleteria.entity.Order;
import com.boleteria.enums.OrderStatus;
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
public class OrderDTO {
    private UUID id;
    private OrderStatus status;
    private LocalDateTime expiresAt;
    private Double totalPrice;
    private List<SeatDto> seats;

    public static OrderDTO fromEntity(Order order) {
        List<SeatDto> seatDTOs = order.getSeats().stream()
                .map(SeatDto::fromEntity)
                .collect(Collectors.toList());

        return new OrderDTO(
                order.getId(),
                order.getStatus(),
                order.getExpiresAt(),
                order.getTotalPrice(),
                seatDTOs);
    }
}
