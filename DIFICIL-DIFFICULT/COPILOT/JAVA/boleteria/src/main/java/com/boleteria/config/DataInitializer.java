package com.boleteria.config;

import com.boleteria.model.*;
import com.boleteria.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import jakarta.annotation.PostConstruct;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@SuppressWarnings("null")
@Component
@Profile("!test")
public class DataInitializer {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    @Autowired
    private VenueRepository venueRepository;

    @Autowired
    private SeatRepository seatRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private PriceTierRepository priceTierRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SeatStatusRepository seatStatusRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @PostConstruct
    @Transactional
    public void init() {
        try {
            seedUsers();
            seedVenueAndEvent();
        } catch (Exception e) {
            logger.error("Error during data initialization", e);
        }
    }

    private void seedUsers() {
        if (userRepository.count() == 0) {
            User admin = new User();
            admin.setName("Admin");
            admin.setEmail("admin@demo.com");
            admin.setPasswordHash(passwordEncoder.encode("admin123"));
            admin.setRole(User.Role.ADMIN);
            userRepository.save(admin);

            User demo = new User();
            demo.setName("Demo User");
            demo.setEmail("demo@boleteria.local");
            demo.setPasswordHash(passwordEncoder.encode("demopass"));
            demo.setRole(User.Role.USER);
            userRepository.save(demo);

            logger.info("Seeded default users: admin and demo");
        }
    }

    private void seedVenueAndEvent() {
        if (venueRepository.count() == 0) {
            Venue v = new Venue();
            v.setName("Teatro Central");
            v.setAddress("Av. Principal 123, Ciudad");
            v.setTotalCapacity(120);
            venueRepository.save(v);

            // create simple layout: 3 sections A,B,C each 4 rows x 10 seats = 120
            List<Seat> seats = new ArrayList<>();
            String[] sections = new String[] { "A", "B", "C" };
            for (String section : sections) {
                for (int row = 1; row <= 4; row++) {
                    for (int num = 1; num <= 10; num++) {
                        Seat s = new Seat(v, section, String.valueOf(row), String.valueOf(num));
                        seats.add(s);
                    }
                }
            }
            seatRepository.saveAll(seats);

            // create event tomorrow
            Event e = new Event();
            e.setVenue(v);
            e.setName("Concierto de Prueba");
            e.setDescription("Un concierto increíble que no te puedes perder");
            e.setStartAt(Instant.now().plus(1, ChronoUnit.DAYS));
            e.setStatus(Event.EventStatus.EN_VENTA);
            e.setHighDemand(false);
            e.setTotalSeats(seats.size());
            e.setAvailableSeats(seats.size());
            eventRepository.save(e);

            // price tiers per section
            PriceTier pA = new PriceTier(e, "A", new BigDecimal("50.00"));
            PriceTier pB = new PriceTier(e, "B", new BigDecimal("40.00"));
            PriceTier pC = new PriceTier(e, "C", new BigDecimal("30.00"));
            priceTierRepository.saveAll(List.of(pA, pB, pC));

            // create seat statuses
            List<SeatStatus> seatStatuses = new ArrayList<>();
            for (Seat s : seats) {
                SeatStatus ss = new SeatStatus(e, s);
                seatStatuses.add(ss);
            }
            seatStatusRepository.saveAll(seatStatuses);

            logger.info("Seeded venue '{}', {} seats and event '{}'", v.getName(), seats.size(), e.getName());
        } else {
            logger.info("Venue(s) already exist, skipping venue/event seeding");
        }
    }
}
