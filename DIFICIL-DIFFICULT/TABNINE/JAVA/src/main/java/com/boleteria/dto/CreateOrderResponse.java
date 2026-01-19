
package com.boleteria.dto;

import com.boleteria.entity.Order;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateOrderResponse {
    private UUID orderId;
    private String status;
    private LocalDateTime expiresAt;
    private double totalPrice;

    public static CreateOrderResponse fromEntity(Order order) {
        return new CreateOrderResponse(
            order.getId(),
            order.getStatus().name(),
            order.getExpiresAt(),
            order.getTotalPrice()
        );
    }
}
