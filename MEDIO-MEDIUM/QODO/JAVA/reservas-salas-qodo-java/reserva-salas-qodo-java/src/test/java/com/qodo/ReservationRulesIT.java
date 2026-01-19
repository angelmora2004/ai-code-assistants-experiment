package com.qodo;

import com.qodo.model.Role;
import com.qodo.model.Room;
import com.qodo.model.User;
import com.qodo.repo.RoomRepository;
import com.qodo.repo.UserRepository;
import com.qodo.service.ReservationService;
import com.qodo.service.RoomService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.*;

@SpringBootTest
@Testcontainers
@ActiveProfiles("test")
public class ReservationRulesIT {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine")
            .withDatabaseName("testdb")
            .withUsername("test")
            .withPassword("test");

    @Autowired UserRepository userRepository;
    @Autowired RoomRepository roomRepository;
    @Autowired RoomService roomService;
    @Autowired ReservationService reservationService;

    @BeforeEach
    void setup(){
        System.setProperty("spring.datasource.url", postgres.getJdbcUrl());
        System.setProperty("spring.datasource.username", postgres.getUsername());
        System.setProperty("spring.datasource.password", postgres.getPassword());
    }

    @Test
    void overlappingReservationShouldFail(){
        User u = new User(); u.setName("U"); u.setEmail("u@example.com"); u.setPasswordHash("x"); u.setRole(Role.USER); userRepository.save(u);
        Room room = new Room(); room.setName("Sala"); room.setCapacity(5); roomRepository.save(room);
        LocalDate d = LocalDate.now(ZoneOffset.UTC);
        Instant s1 = d.atTime(10,0).toInstant(ZoneOffset.UTC);
        Instant e1 = d.atTime(11,0).toInstant(ZoneOffset.UTC);
        reservationService.create(u, room.getId(), s1, e1);
        IllegalStateException ex = Assertions.assertThrows(IllegalStateException.class, () ->
                reservationService.create(u, room.getId(), d.atTime(10,30).toInstant(ZoneOffset.UTC), d.atTime(11,30).toInstant(ZoneOffset.UTC)));
        Assertions.assertTrue(ex.getMessage().toLowerCase().contains("solapa"));
    }

    @Test
    void outsideHoursShouldFail(){
        User u = new User(); u.setName("U"); u.setEmail("u2@example.com"); u.setPasswordHash("x"); u.setRole(Role.USER); userRepository.save(u);
        Room room = new Room(); room.setName("Sala2"); room.setCapacity(5); roomRepository.save(room);
        LocalDate d = LocalDate.now(ZoneOffset.UTC);
        Assertions.assertThrows(IllegalArgumentException.class, () ->
                reservationService.create(u, room.getId(), d.atTime(7,0).toInstant(ZoneOffset.UTC), d.atTime(8,30).toInstant(ZoneOffset.UTC)));
        Assertions.assertThrows(IllegalArgumentException.class, () ->
                reservationService.create(u, room.getId(), d.atTime(19,0).toInstant(ZoneOffset.UTC), d.atTime(20,30).toInstant(ZoneOffset.UTC)));
    }

    @Test
    void userLimitsShouldFail(){
        User u = new User(); u.setName("U"); u.setEmail("u3@example.com"); u.setPasswordHash("x"); u.setRole(Role.USER); userRepository.save(u);
        Room room = new Room(); room.setName("Sala3"); room.setCapacity(5); roomRepository.save(room);
        LocalDate d = LocalDate.now(ZoneOffset.UTC);
        reservationService.create(u, room.getId(), d.atTime(8,0).toInstant(ZoneOffset.UTC), d.atTime(9,0).toInstant(ZoneOffset.UTC));
        reservationService.create(u, room.getId(), d.atTime(9,0).toInstant(ZoneOffset.UTC), d.atTime(10,0).toInstant(ZoneOffset.UTC));
        Assertions.assertThrows(IllegalArgumentException.class, () ->
                reservationService.create(u, room.getId(), d.atTime(10,0).toInstant(ZoneOffset.UTC), d.atTime(11,0).toInstant(ZoneOffset.UTC)));
    }
}
