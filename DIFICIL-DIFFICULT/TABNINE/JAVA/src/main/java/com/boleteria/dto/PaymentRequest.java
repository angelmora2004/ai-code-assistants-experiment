
package com.boleteria.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class PaymentRequest {
    @NotNull(message = "Order ID cannot be null")
    private UUID orderId;

    // Este token sería generado por el frontend a través de una librería como Stripe.js
    @NotBlank(message = "Payment method token is required")
    private String paymentMethodToken;
}
