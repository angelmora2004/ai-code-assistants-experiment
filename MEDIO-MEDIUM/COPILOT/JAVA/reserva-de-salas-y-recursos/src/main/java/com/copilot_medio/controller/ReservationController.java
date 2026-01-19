package com.copilot_medio.controller;

import com.copilot_medio.dto.CreateReservationRequest;
import com.copilot_medio.model.Reservation;
import com.copilot_medio.model.User;
import com.copilot_medio.service.ReservationService;
import io.javalin.http.Context;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class ReservationController {
    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    public void getAllReservations(Context ctx) {
        try {
            Long roomId = ctx.queryParam("roomId") != null ? Long.parseLong(ctx.queryParam("roomId")) : null;
            LocalDate date = ctx.queryParam("date") != null ? LocalDate.parse(ctx.queryParam("date")) : null;
            int page = ctx.queryParam("page") != null ? Integer.parseInt(ctx.queryParam("page")) : 0;
            int size = ctx.queryParam("size") != null ? Integer.parseInt(ctx.queryParam("size")) : 10;

            List<Reservation> reservations = reservationService.getAllReservations(roomId, date, page, size);
            ctx.json(reservations);
        } catch (NumberFormatException e) {
            ctx.status(400).json(Map.of("error", "Invalid query parameters"));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void getMyReservations(Context ctx) {
        try {
            User user = ctx.attribute("user");
            List<Reservation> reservations = reservationService.getMyReservations(user.getId());
            ctx.json(reservations);
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void createReservation(Context ctx) {
        try {
            User user = ctx.attribute("user");
            CreateReservationRequest request = ctx.bodyAsClass(CreateReservationRequest.class);
            Reservation reservation = reservationService.createReservation(request, user.getId());
            ctx.status(201).json(reservation);
        } catch (ReservationService.ConflictException e) {
            ctx.status(409).json(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException e) {
            ctx.status(400).json(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void cancelReservation(Context ctx) {
        try {
            User user = ctx.attribute("user");
            Long id = Long.parseLong(ctx.pathParam("id"));
            Reservation reservation = reservationService.cancelReservation(id, user.getId());
            ctx.json(reservation);
        } catch (NumberFormatException e) {
            ctx.status(400).json(Map.of("error", "Invalid reservation ID"));
        } catch (ReservationService.ForbiddenException e) {
            ctx.status(403).json(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException e) {
            ctx.status(400).json(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }
}
