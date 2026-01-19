package com.boleteria.service;

import com.boleteria.model.Event;
import com.boleteria.model.Hold;
import com.boleteria.model.Order;
import com.boleteria.model.QueueEntry;
import com.boleteria.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class ScheduledTaskService {
    
    private static final Logger logger = LoggerFactory.getLogger(ScheduledTaskService.class);
    
    @Autowired
    private HoldRepository holdRepository;
    
    @Autowired
    private SeatStatusRepository seatStatusRepository;
    
    @Autowired
    private EventRepository eventRepository;
    
    @Autowired
    private OrderRepository orderRepository;
    
    @Autowired
    private QueueEntryRepository queueEntryRepository;
    
    @Autowired
    private EventService eventService;
    
    // Run every 30 seconds to check for expired holds
    @Scheduled(fixedDelay = 30000)
    @Transactional
    public void releaseExpiredHolds() {
        logger.debug("Checking for expired holds...");
        
        List<Hold> expiredHolds = holdRepository.findExpiredHolds(Instant.now());
        
        for (Hold hold : expiredHolds) {
            try {
                logger.info("Releasing expired hold with id={}, eventId={}, userId={}", 
                           hold.getId(), hold.getEvent().getId(), hold.getUser().getId());
                
                // Release seats
                int releasedSeats = seatStatusRepository.releaseSeatsFromHold(hold.getId());
                
                // Mark hold as released
                hold.release("TTL_EXPIRED");
                holdRepository.save(hold);
                
                // Update event available seats count
                Event event = hold.getEvent();
                event.setAvailableSeats(event.getAvailableSeats() + releasedSeats);
                eventRepository.save(event);
                
                // Check if there's a pending order for this hold and expire it
                List<Order> pendingOrders = orderRepository.findByEventIdOrderByCreatedAtDesc(hold.getEvent().getId());
                for (Order order : pendingOrders) {
                    if (order.getHold() != null && order.getHold().getId().equals(hold.getId()) && order.isPending()) {
                        order.markAsExpired();
                        orderRepository.save(order);
                        logger.info("Expired pending order with id={} for expired hold", order.getId());
                        break;
                    }
                }
                
                // Emit seat released events
                eventService.emitSeatReleasedEvents(hold.getEvent().getId(), releasedSeats);
                
            } catch (Exception e) {
                logger.error("Error releasing expired hold with id={}: {}", hold.getId(), e.getMessage(), e);
            }
        }
        
        if (!expiredHolds.isEmpty()) {
            logger.info("Released {} expired holds", expiredHolds.size());
        }
    }
    
    // Run every 2 minutes to check for expired orders
    @Scheduled(fixedDelay = 120000)
    @Transactional
    public void expireOldPendingOrders() {
        logger.debug("Checking for expired pending orders...");
        
        // Orders older than 15 minutes should be expired
        Instant cutoffTime = Instant.now().minus(15, ChronoUnit.MINUTES);
        List<Order> expiredOrders = orderRepository.findExpiredPendingOrders(cutoffTime);
        
        for (Order order : expiredOrders) {
            try {
                logger.info("Expiring old pending order with id={}, orderId={}", order.getId(), order.getId());
                
                order.markAsExpired();
                orderRepository.save(order);
                
            } catch (Exception e) {
                logger.error("Error expiring old order with id={}: {}", order.getId(), e.getMessage(), e);
            }
        }
        
        if (!expiredOrders.isEmpty()) {
            logger.info("Expired {} old pending orders", expiredOrders.size());
        }
    }
    
    // Run every minute to clean up expired queue entries
    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void cleanupExpiredQueueEntries() {
        logger.debug("Checking for expired queue entries...");
        
        List<QueueEntry> expiredEntries = queueEntryRepository.findExpiredAdmittedEntries(Instant.now());
        
        for (QueueEntry entry : expiredEntries) {
            try {
                logger.info("Cleaning up expired queue entry with id={}, eventId={}, userId={}", 
                           entry.getId(), entry.getEvent().getId(), entry.getUser().getId());
                
                queueEntryRepository.delete(entry);
                
            } catch (Exception e) {
                logger.error("Error cleaning up expired queue entry with id={}: {}", entry.getId(), e.getMessage(), e);
            }
        }
        
        if (!expiredEntries.isEmpty()) {
            logger.info("Cleaned up {} expired queue entries", expiredEntries.size());
        }
    }
}