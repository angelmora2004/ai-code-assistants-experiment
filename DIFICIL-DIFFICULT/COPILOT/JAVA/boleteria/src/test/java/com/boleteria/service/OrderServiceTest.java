package com.boleteria.service;

import com.boleteria.model.*;
import com.boleteria.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SuppressWarnings("null")
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private HoldRepository holdRepository;

    @Mock
    private SeatStatusRepository seatStatusRepository;

    @Mock
    private PriceTierRepository priceTierRepository;

    @Mock
    private PaymentAttemptRepository paymentAttemptRepository;

    @Mock
    private PaymentService paymentService;

    @Mock
    private EventService eventService;

    @InjectMocks
    private OrderService orderService;

    private Order testOrder;
    private Hold testHold;
    private Event testEvent;
    private User testUser;
    private Seat testSeat;
    private SeatStatus seatStatus;

    @BeforeEach
    void setUp() {
        // Setup test entities
        testEvent = new Event();
        testEvent.setId(1L);
        testEvent.setName("Test Event");
        testEvent.setStatus(Event.EventStatus.EN_VENTA);
        testEvent.setAvailableSeats(100); // Initialize available seats
        testEvent.setTotalSeats(100);

        testSeat = new Seat();
        testSeat.setId(1L);
        testSeat.setSection("A");
        testSeat.setRow("1");
        testSeat.setNumber("1");

        testUser = new User();
        testUser.setId(1L);
        testUser.setEmail("test@example.com");

        testHold = new Hold(testEvent, testUser, Instant.now().plusSeconds(300));
        testHold.setId(1L);

        seatStatus = new SeatStatus(testEvent, testSeat);
        seatStatus.setStatus(SeatStatus.Status.HELD);
        seatStatus.setHold(testHold);

        testOrder = new Order(testUser, testEvent, testHold, BigDecimal.valueOf(100.00), "test-key-123");
        testOrder.setId(1L);
    }

    @Test
    void testGetOrderById_Success() {
        // Given
        when(orderRepository.findByIdWithHold(1L)).thenReturn(testOrder);

        // When
        Order result = orderService.getOrderById(1L);

        // Then
        assertNotNull(result);
        assertEquals(testOrder.getId(), result.getId());
        assertEquals(testOrder.getStatus(), result.getStatus());
        verify(orderRepository, times(1)).findByIdWithHold(1L);
    }

    @Test
    void testGetOrderById_NotFound() {
        // Given
        when(orderRepository.findByIdWithHold(999L)).thenReturn(null);

        // When
        Order result = orderService.getOrderById(999L);

        // Then
        assertNull(result);
        verify(orderRepository, times(1)).findByIdWithHold(999L);
    }

    @Test
    void testGetUserOrders() {
        // Given
        List<Order> userOrders = Arrays.asList(testOrder);
        when(orderRepository.findByUserIdOrderByCreatedAtDesc(1L))
                .thenReturn(userOrders);

        // When
        List<Order> result = orderService.getUserOrders(1L);

        // Then
        assertNotNull(result);
        assertEquals(1, result.size());
        Order orderResult = result.get(0);
        assertEquals(testOrder.getId(), orderResult.getId());
        assertEquals(testOrder.getEvent().getId(), orderResult.getEvent().getId());
        verify(orderRepository, times(1)).findByUserIdOrderByCreatedAtDesc(1L);
    }

    @Test
    void testCreateOrder_Success() {
        // Given
        when(holdRepository.findByIdWithSeats(1L)).thenReturn(testHold);
        when(orderRepository.findByUserIdAndEventIdAndIdempotencyKey(1L, 1L, "test-key-123"))
                .thenReturn(Optional.empty());
        when(orderRepository.save(any(Order.class))).thenReturn(testOrder);
        when(seatStatusRepository.findByHoldId(1L)).thenReturn(Arrays.asList(seatStatus));

        List<PriceTier> priceTiers = Arrays.asList(
                new PriceTier(testEvent, "A", BigDecimal.valueOf(100.00)));
        when(priceTierRepository.findByEventIdOrderBySection(1L)).thenReturn(priceTiers);

        // When
        Order result = orderService.createOrder(1L, "test-key-123", testUser);

        // Then
        assertNotNull(result);
        verify(holdRepository, times(1)).findByIdWithSeats(1L);
        verify(orderRepository, times(1)).save(any(Order.class));
        verify(paymentService, times(1)).initiatePayment(any(Order.class));
    }

    @Test
    void testCreateOrder_HoldNotFound() {
        // Given
        when(holdRepository.findByIdWithSeats(999L)).thenReturn(null);

        // When & Then
        assertThrows(RuntimeException.class, () -> {
            orderService.createOrder(999L, "test-key-123", testUser);
        });

        verify(holdRepository, times(1)).findByIdWithSeats(999L);
        verify(orderRepository, never()).save(any(Order.class));
    }

    @Test
    void testProcessPaymentSuccess() {
        // Given
        when(orderRepository.findByIdWithHold(1L)).thenReturn(testOrder);
        when(seatStatusRepository.findByHoldId(1L)).thenReturn(Arrays.asList(seatStatus));
        when(seatStatusRepository.markSeatsAsSold(1L, testOrder)).thenReturn(1);
        when(paymentAttemptRepository.findByProviderReference("ref123")).thenReturn(Optional.empty());

        // When
        orderService.processPaymentSuccess(1L, "ref123");

        // Then
        verify(orderRepository, times(1)).findByIdWithHold(1L);
        verify(seatStatusRepository, times(1)).markSeatsAsSold(1L, testOrder);
        verify(orderRepository, times(1)).save(testOrder);
        verify(eventService, times(1)).emitSeatSoldEvent(eq(1L), anyList());
    }

    @Test
    void testProcessPaymentFailure() {
        // Given
        when(orderRepository.findByIdWithHold(1L)).thenReturn(testOrder);
        when(seatStatusRepository.releaseSeatsFromHold(1L)).thenReturn(1);
        when(paymentAttemptRepository.findByProviderReference("ref123")).thenReturn(Optional.empty());

        // When
        orderService.processPaymentFailure(1L, "Payment failed", "ref123");

        // Then
        verify(orderRepository, times(1)).findByIdWithHold(1L);
        verify(seatStatusRepository, times(1)).releaseSeatsFromHold(1L);
        verify(orderRepository, times(1)).save(testOrder);
        verify(holdRepository, times(1)).save(testHold);
        verify(eventService, times(1)).emitSeatReleasedEvents(1L, 1);
    }

    @Test
    void testSubscribeToOrderStream() {
        // Given
        Long orderId = 1L;

        // When
        var emitter = orderService.subscribeToOrderStream(orderId);

        // Then
        assertNotNull(emitter);
        assertEquals(Long.MAX_VALUE, emitter.getTimeout());
    }
}