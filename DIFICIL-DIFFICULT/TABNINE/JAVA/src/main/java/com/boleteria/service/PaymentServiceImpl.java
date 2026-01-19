
package com.boleteria.service;

import com.boleteria.dto.PaymentResponse;
import com.boleteria.entity.Order;
import com.boleteria.entity.Seat;
import com.boleteria.entity.User;
import com.boleteria.enums.OrderStatus;
import com.boleteria.exception.ResourceNotFoundException;
import com.boleteria.repository.OrderRepository;
import com.stripe.Stripe;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.net.Webhook;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final OrderRepository orderRepository;

    @Value("${stripe.api.key}")
    private String stripeApiKey;

    @Value("${stripe.webhook.secret}")
    private String stripeWebhookSecret;

    @PostConstruct
    public void init() {
        Stripe.apiKey = stripeApiKey;
    }

    @Override
    @Transactional
    public PaymentResponse processPayment(UUID orderId, User user) throws StripeException {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        if (order.getStatus() != OrderStatus.PENDING || order.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalStateException("Order is not available for payment.");
        }

        // Procesar pago automático sin Stripe
        // Confirmar la orden y marcar asientos como vendidos
        order.setStatus(OrderStatus.CONFIRMED);
        for (Seat seat : order.getSeats()) {
            seat.setStatus(Seat.SeatStatus.SOLD);
        }
        orderRepository.save(order);

        log.info("Order {} confirmed with automatic payment.", order.getId());

        return new PaymentResponse(
                "succeeded",
                "Reserva confirmada exitosamente.",
                "auto-payment-" + order.getId());
    }

    @Override
    @Transactional
    public void handleStripeWebhook(String payload, String sigHeader) {
        // Webhook handling not needed for automatic payment
        log.info("Webhook received but not processed for automatic payment mode.");
    }
}
