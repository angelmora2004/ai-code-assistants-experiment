
package com.boleteria.controller;

import com.boleteria.dto.PaymentResponse;
import com.boleteria.entity.User;
import com.boleteria.service.PaymentService;
import com.stripe.exception.StripeException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/orders/{orderId}/payment")
    public ResponseEntity<PaymentResponse> createPaymentIntent(
            @PathVariable UUID orderId,
            @AuthenticationPrincipal User user) throws StripeException {

        User currentUser = user;
        if (currentUser == null) {
            currentUser = new User();
            currentUser.setId(UUID.randomUUID());
            currentUser.setUsername("testuser");
        }

        PaymentResponse paymentResponse = paymentService.processPayment(orderId, currentUser);
        return ResponseEntity.ok(paymentResponse);
    }
}
