package com.dificil.config;

import com.dificil.entity.*;
import com.dificil.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Component
public class DataLoader implements CommandLineRunner {

    @Autowired
    private VenueRepository venueRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private PriceTierRepository priceTierRepository;

    @Autowired
    private SeatRepository seatRepository;

    @Autowired
    private TicketRepository ticketRepository;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        // Check if data already exists
        if (eventRepository.findAll().isEmpty()) {
            loadInitialData();
        }
    }

    private void loadInitialData() {
        // Get or create venues
        Venue venue1 = venueRepository.findById(1L).orElse(null);
        if (venue1 == null) {
            venue1 = Venue.builder()
                    .name("Teatro Principal")
                    .rows(10)
                    .columns(12)
                    .build();
            venue1 = venueRepository.save(venue1);
            createSeatsForVenue(venue1);
        }

        // Create events
        Instant now = Instant.now();
        Event event1 = Event.builder()
                .venue(venue1)
                .name("Concierto de Rock")
                .startAt(now.plus(7, ChronoUnit.DAYS))
                .status(EventStatus.EN_VENTA)
                .highDemand(false)
                .build();
        event1 = eventRepository.save(event1);
        createTicketsForEvent(event1);
        createPriceTiersForEvent(event1);

        Event event2 = Event.builder()
                .venue(venue1)
                .name("Festival de Música")
                .startAt(now.plus(14, ChronoUnit.DAYS))
                .status(EventStatus.EN_VENTA)
                .highDemand(true)
                .build();
        event2 = eventRepository.save(event2);
        createTicketsForEvent(event2);
        createPriceTiersForEvent(event2);
    }

    private void createSeatsForVenue(Venue venue) {
        String[] sections = { "A", "B", "C", "D" };
        for (String section : sections) {
            for (int row = 1; row <= venue.getRows(); row++) {
                for (int col = 1; col <= venue.getColumns(); col++) {
                    Seat seat = Seat.builder()
                            .venue(venue)
                            .section(section)
                            .row(row)
                            .number(col)
                            .build();
                    seatRepository.save(seat);
                }
            }
        }
    }

    private void createTicketsForEvent(Event event) {
        var seats = seatRepository.findByVenueId(event.getVenue().getId());
        seats.forEach(seat -> {
            Ticket ticket = Ticket.builder()
                    .event(event)
                    .seat(seat)
                    .status(SeatStatus.AVAILABLE)
                    .version(0L)
                    .build();
            ticketRepository.save(ticket);
        });
    }

    private void createPriceTiersForEvent(Event event) {
        String[] sections = { "A", "B", "C", "D" };
        BigDecimal[] prices = { new BigDecimal("150.00"), new BigDecimal("120.00"),
                new BigDecimal("100.00"), new BigDecimal("80.00") };

        for (int i = 0; i < sections.length; i++) {
            PriceTier tier = PriceTier.builder()
                    .event(event)
                    .section(sections[i])
                    .price(prices[i])
                    .build();
            priceTierRepository.save(tier);
        }
    }

}
