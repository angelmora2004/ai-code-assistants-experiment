package com.boleteria.service;

import com.boleteria.model.*;
import com.boleteria.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@SuppressWarnings("null")
@Service
public class OrderService {

    private static final Logger logger = LoggerFactory.getLogger(OrderService.class);

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private HoldRepository holdRepository;

    @Autowired
    private SeatStatusRepository seatStatusRepository;

    @Autowired
    private PriceTierRepository priceTierRepository;

    @Autowired
    private PaymentAttemptRepository paymentAttemptRepository;

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private EventService eventService;

    // SSE emitters by orderId
    private final Map<Long, List<SseEmitter>> orderEmitters = new ConcurrentHashMap<>();

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public Order createOrder(Long holdId, String idempotencyKey, User user) {
        logger.info("Creating order for holdId={}, userId={}, idempotencyKey={}", holdId, user.getId(), idempotencyKey);

        // Get hold with seats
        Hold hold = holdRepository.findByIdWithSeats(holdId);
        if (hold == null) {
            throw new RuntimeException("Hold not found");
        }

        // Verify user owns the hold
        if (!hold.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized to create order for this hold");
        }

        // Check if hold is still active
        if (!hold.isActive()) {
            throw new RuntimeException("Hold has expired or been released");
        }

        // Check for existing order with same idempotency key
        Optional<Order> existingOrder = orderRepository.findByUserIdAndEventIdAndIdempotencyKey(
                user.getId(), hold.getEvent().getId(), idempotencyKey);

        if (existingOrder.isPresent()) {
            logger.info("Returning existing order for idempotencyKey={}", idempotencyKey);
            return existingOrder.get();
        }

        // Calculate total price
        BigDecimal total = calculateOrderTotal(hold);

        // Create order
        Order order = new Order(user, hold.getEvent(), hold, total, idempotencyKey);
        order = orderRepository.save(order);

        // Initiate payment asynchronously
        paymentService.initiatePayment(order);

        logger.info("Successfully created order with id={} for holdId={}", order.getId(), holdId);
        return order;
    }

    public Order getOrderById(Long orderId) {
        return orderRepository.findByIdWithHold(orderId);
    }

    public List<Order> getUserOrders(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional
    public void processPaymentSuccess(Long orderId, String providerReference) {
        logger.info("Processing payment success for orderId={}, providerRef={}", orderId, providerReference);

        Order order = orderRepository.findByIdWithHold(orderId);
        if (order == null) {
            logger.error("Order not found for payment success: orderId={}", orderId);
            return;
        }

        if (!order.isPending()) {
            logger.warn("Order is not pending, ignoring payment success: orderId={}, status={}", orderId,
                    order.getStatus());
            return;
        }

        try {
            // Mark seats as sold atomically
            Hold hold = order.getHold();
            List<SeatStatus> seatStatuses = seatStatusRepository.findByHoldId(hold.getId());

            // Verify all seats are still held by this hold
            List<Long> seatIds = new ArrayList<>();
            for (SeatStatus seatStatus : seatStatuses) {
                if (!seatStatus.isHeldBy(hold)) {
                    logger.error("Seat is not held by the order's hold: seatId={}, holdId={}",
                            seatStatus.getSeat().getId(), hold.getId());
                    throw new RuntimeException("Seat concurrency conflict during payment processing");
                }
                seatIds.add(seatStatus.getSeat().getId());
            }

            // Mark seats as sold
            int soldSeats = seatStatusRepository.markSeatsAsSold(hold.getId(), order);

            // Mark order as paid
            order.markAsPaid();
            orderRepository.save(order);

            // Update payment attempt
            PaymentAttempt paymentAttempt = paymentAttemptRepository.findByProviderReference(providerReference)
                    .orElse(null);
            if (paymentAttempt != null) {
                paymentAttempt.markAsSuccessful();
                paymentAttemptRepository.save(paymentAttempt);
            }

            // Emit events
            eventService.emitSeatSoldEvent(hold.getEvent().getId(), seatIds);
            emitOrderPaymentSucceeded(orderId);

            logger.info("Successfully processed payment success for orderId={}, sold {} seats", orderId, soldSeats);

        } catch (OptimisticLockingFailureException e) {
            logger.error("Optimistic locking failure during payment processing for orderId={}", orderId, e);
            processPaymentFailure(orderId, "Concurrency conflict during payment processing", providerReference);
        } catch (Exception e) {
            logger.error("Error processing payment success for orderId={}", orderId, e);
            processPaymentFailure(orderId, "Error during payment processing: " + e.getMessage(), providerReference);
        }
    }

    @Transactional
    public void processPaymentFailure(Long orderId, String errorMessage, String providerReference) {
        logger.info("Processing payment failure for orderId={}, error={}", orderId, errorMessage);

        Order order = orderRepository.findByIdWithHold(orderId);
        if (order == null) {
            logger.error("Order not found for payment failure: orderId={}", orderId);
            return;
        }

        if (!order.isPending()) {
            logger.warn("Order is not pending, ignoring payment failure: orderId={}, status={}", orderId,
                    order.getStatus());
            return;
        }

        // Mark order as failed
        order.markAsFailed();
        orderRepository.save(order);

        // Release seats if hold still exists and is active
        Hold hold = order.getHold();
        if (hold != null && hold.isActive()) {
            int releasedSeats = seatStatusRepository.releaseSeatsFromHold(hold.getId());

            hold.release("PAYMENT_FAILED");
            holdRepository.save(hold);

            // Update event available seats
            Event event = hold.getEvent();
            event.setAvailableSeats(event.getAvailableSeats() + releasedSeats);

            eventService.emitSeatReleasedEvents(hold.getEvent().getId(), releasedSeats);
        }

        // Update payment attempt
        if (providerReference != null) {
            PaymentAttempt paymentAttempt = paymentAttemptRepository.findByProviderReference(providerReference)
                    .orElse(null);
            if (paymentAttempt != null) {
                paymentAttempt.markAsFailed(errorMessage);
                paymentAttemptRepository.save(paymentAttempt);
            }
        }

        // Emit events
        emitOrderPaymentFailed(orderId, errorMessage);

        logger.info("Successfully processed payment failure for orderId={}", orderId);
    }

    // SSE Methods for Order Streams
    public SseEmitter subscribeToOrderStream(Long orderId) {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);

        // Add emitter to the list for this order
        orderEmitters.computeIfAbsent(orderId, k -> new CopyOnWriteArrayList<>()).add(emitter);

        // Remove emitter when completed or timed out
        emitter.onCompletion(() -> removeOrderEmitter(orderId, emitter));
        emitter.onTimeout(() -> removeOrderEmitter(orderId, emitter));
        emitter.onError((ex) -> removeOrderEmitter(orderId, emitter));

        logger.debug("New SSE subscription for orderId={}, total emitters={}",
                orderId, orderEmitters.get(orderId).size());

        return emitter;
    }

    public void emitOrderPaymentProcessing(Long orderId) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "PaymentProcessing");
        event.put("orderId", orderId);
        event.put("timestamp", Instant.now());

        sendToOrderSubscribers(orderId, event);
    }

    public void emitOrderPaymentSucceeded(Long orderId) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "PaymentSucceeded");
        event.put("orderId", orderId);
        event.put("timestamp", Instant.now());

        sendToOrderSubscribers(orderId, event);
    }

    public void emitOrderPaymentFailed(Long orderId, String reason) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "PaymentFailed");
        event.put("orderId", orderId);
        event.put("reason", reason);
        event.put("timestamp", Instant.now());

        sendToOrderSubscribers(orderId, event);
    }

    public void emitOrderExpired(Long orderId) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", "OrderExpired");
        event.put("orderId", orderId);
        event.put("timestamp", Instant.now());

        sendToOrderSubscribers(orderId, event);
    }

    private void sendToOrderSubscribers(Long orderId, Object data) {
        List<SseEmitter> emitters = orderEmitters.get(orderId);
        if (emitters == null || emitters.isEmpty()) {
            return;
        }

        List<SseEmitter> deadEmitters = new ArrayList<>();

        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event()
                        .name("order-update")
                        .data(data));
            } catch (IOException e) {
                logger.debug("Failed to send SSE event to emitter: {}", e.getMessage());
                deadEmitters.add(emitter);
            }
        }

        // Remove dead emitters
        emitters.removeAll(deadEmitters);
    }

    private void removeOrderEmitter(Long orderId, SseEmitter emitter) {
        List<SseEmitter> emitters = orderEmitters.get(orderId);
        if (emitters != null) {
            emitters.remove(emitter);
            if (emitters.isEmpty()) {
                orderEmitters.remove(orderId);
            }
        }
    }

    private BigDecimal calculateOrderTotal(Hold hold) {
        BigDecimal total = BigDecimal.ZERO;

        List<SeatStatus> seatStatuses = seatStatusRepository.findByHoldId(hold.getId());
        Map<String, BigDecimal> pricingBySection = new HashMap<>();

        // Get pricing for each section
        List<PriceTier> priceTiers = priceTierRepository.findByEventIdOrderBySection(hold.getEvent().getId());
        for (PriceTier tier : priceTiers) {
            pricingBySection.put(tier.getSection(), tier.getPrice());
        }

        // Calculate total based on seat sections
        for (SeatStatus seatStatus : seatStatuses) {
            String section = seatStatus.getSeat().getSection();
            BigDecimal seatPrice = pricingBySection.get(section);
            if (seatPrice != null) {
                total = total.add(seatPrice);
            }
        }

        return total;
    }
}