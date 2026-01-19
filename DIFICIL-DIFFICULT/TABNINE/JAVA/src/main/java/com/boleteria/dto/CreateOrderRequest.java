
package com.boleteria.dto;

import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
public class CreateOrderRequest {
    private UUID eventId;
    private List<UUID> seatIds;
}
