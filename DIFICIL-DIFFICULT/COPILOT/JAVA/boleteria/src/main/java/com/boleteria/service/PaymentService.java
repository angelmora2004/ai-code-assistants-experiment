package com.boleteria.service;

import com.boleteria.model.Order;
import com.boleteria.model.PaymentAttempt;
import com.boleteria.repository.PaymentAttemptRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Random;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

@Service
public class PaymentService {

    private static final Logger logger = LoggerFactory.getLogger(PaymentService.class);

    @Autowired
    private PaymentAttemptRepository paymentAttemptRepository;

    @Autowired
    private ApplicationContext applicationContext;

    private final Random random = new Random();

    @Async
    @Transactional
    public CompletableFuture<Void> initiatePayment(Order order) {
        logger.info("Initiating payment for orderId={}", order.getId());

        // Create payment attempt
        PaymentAttempt attempt = new PaymentAttempt(order);
        String providerRef = "PAY_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        attempt.markAsProcessing(providerRef);
        attempt = paymentAttemptRepository.save(attempt);

        // Get OrderService lazily to avoid circular dependency
        OrderService orderService = applicationContext.getBean(OrderService.class);

        // Emit processing event
        orderService.emitOrderPaymentProcessing(order.getId());

        // Simulate async payment processing
        return CompletableFuture.runAsync(() -> {
            try {
                // Simulate payment processing time (2-8 seconds)
                int processingTimeSeconds = 2 + random.nextInt(7);
                TimeUnit.SECONDS.sleep(processingTimeSeconds);

                // Simulate payment result (90% success rate)
                boolean paymentSuccess = random.nextDouble() < 0.9;

                if (paymentSuccess) {
                    logger.info("Payment succeeded for orderId={}, providerRef={}", order.getId(), providerRef);
                    orderService.processPaymentSuccess(order.getId(), providerRef);
                } else {
                    logger.info("Payment failed for orderId={}, providerRef={}", order.getId(), providerRef);
                    orderService.processPaymentFailure(order.getId(), "Payment declined by provider", providerRef);
                }

            } catch (InterruptedException e) {
                logger.error("Payment processing interrupted for orderId={}", order.getId(), e);
                Thread.currentThread().interrupt();
                orderService.processPaymentFailure(order.getId(), "Payment processing interrupted", providerRef);
            } catch (Exception e) {
                logger.error("Error during payment processing for orderId={}", order.getId(), e);
                orderService.processPaymentFailure(order.getId(), "Internal payment processing error", providerRef);
            }
        });
    }

    /**
     * Webhook endpoint method for real payment providers
     */
    @Transactional
    public void handlePaymentWebhook(String providerReference, String status, String errorMessage) {
        logger.info("Received payment webhook: providerRef={}, status={}", providerReference, status);

        PaymentAttempt attempt = paymentAttemptRepository.findByProviderReference(providerReference)
                .orElse(null);

        if (attempt == null) {
            logger.warn("Payment attempt not found for providerRef={}", providerReference);
            return;
        }

        Order order = attempt.getOrder();
        OrderService orderService = applicationContext.getBean(OrderService.class);

        switch (status.toUpperCase()) {
            case "SUCCESS":
            case "COMPLETED":
            case "PAID":
                orderService.processPaymentSuccess(order.getId(), providerReference);
                break;
            case "FAILED":
            case "DECLINED":
            case "ERROR":
                orderService.processPaymentFailure(order.getId(),
                        errorMessage != null ? errorMessage : "Payment failed", providerReference);
                break;
            default:
                logger.warn("Unknown payment status received: {} for providerRef={}", status, providerReference);
                break;
        }
    }
}