
package com.boleteria.controller;

import com.boleteria.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/webhooks")
@RequiredArgsConstructor
public class WebhookController {

    private final PaymentService paymentService;

    // La cabecera "Stripe-Signature" es usada por Stripe para verificar la autenticidad del webhook.
    // El endpoint debe ser público.
    @PostMapping("/stripe")
    public ResponseEntity<String> handleStripeWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String sigHeader) {

        log.info("Received Stripe webhook.");

        try {
            paymentService.handleStripeWebhook(payload, sigHeader);
        } catch (Exception e) {
            log.error("Error handling Stripe webhook", e);
            // Devolver un 4xx indica a Stripe que no reintente este webhook.
            // Devolver un 5xx haría que Stripe lo reintente.
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Webhook error: " + e.getMessage());
        }

        log.info("Stripe webhook processed successfully.");
        return ResponseEntity.ok("Received");
    }
}
