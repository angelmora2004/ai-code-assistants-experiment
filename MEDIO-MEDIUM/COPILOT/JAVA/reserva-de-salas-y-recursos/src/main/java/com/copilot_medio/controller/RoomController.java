package com.copilot_medio.controller;

import com.copilot_medio.dto.TimeSlot;
import com.copilot_medio.model.Room;
import com.copilot_medio.service.ReservationService;
import com.copilot_medio.service.RoomService;
import io.javalin.http.Context;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class RoomController {
    private final RoomService roomService;
    private final ReservationService reservationService;

    public RoomController(RoomService roomService, ReservationService reservationService) {
        this.roomService = roomService;
        this.reservationService = reservationService;
    }

    public void getAllRooms(Context ctx) {
        try {
            int page = ctx.queryParam("page") != null ? Integer.parseInt(ctx.queryParam("page")) : 0;
            int size = ctx.queryParam("size") != null ? Integer.parseInt(ctx.queryParam("size")) : 10;
            String search = ctx.queryParam("search");
            Integer minCapacity = ctx.queryParam("minCapacity") != null 
                ? Integer.parseInt(ctx.queryParam("minCapacity")) : null;
            String resource = ctx.queryParam("resource");

            List<Room> rooms = roomService.getAllRooms(page, size, search, minCapacity, resource);
            long total = roomService.countRooms(search, minCapacity, resource);

            ctx.json(Map.of(
                "rooms", rooms,
                "total", total,
                "page", page,
                "size", size
            ));
        } catch (NumberFormatException e) {
            ctx.status(400).json(Map.of("error", "Invalid query parameters"));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void getRoomById(Context ctx) {
        try {
            Long id = Long.parseLong(ctx.pathParam("id"));
            Optional<Room> room = roomService.getRoomById(id);
            if (room.isPresent()) {
                ctx.json(room.get());
            } else {
                ctx.status(404).json(Map.of("error", "Room not found"));
            }
        } catch (NumberFormatException e) {
            ctx.status(400).json(Map.of("error", "Invalid room ID"));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void createRoom(Context ctx) {
        try {
            Room room = ctx.bodyAsClass(Room.class);
            Room created = roomService.createRoom(room);
            ctx.status(201).json(created);
        } catch (IllegalArgumentException e) {
            ctx.status(400).json(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void updateRoom(Context ctx) {
        try {
            Long id = Long.parseLong(ctx.pathParam("id"));
            Room room = ctx.bodyAsClass(Room.class);
            Room updated = roomService.updateRoom(id, room);
            ctx.json(updated);
        } catch (NumberFormatException e) {
            ctx.status(400).json(Map.of("error", "Invalid room ID"));
        } catch (IllegalArgumentException e) {
            ctx.status(400).json(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void deleteRoom(Context ctx) {
        try {
            Long id = Long.parseLong(ctx.pathParam("id"));
            roomService.deleteRoom(id);
            ctx.status(204);
        } catch (NumberFormatException e) {
            ctx.status(400).json(Map.of("error", "Invalid room ID"));
        } catch (IllegalArgumentException e) {
            ctx.status(404).json(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void getAvailability(Context ctx) {
        try {
            Long id = Long.parseLong(ctx.pathParam("id"));
            String dateStr = ctx.queryParam("date");
            
            if (dateStr == null) {
                ctx.status(400).json(Map.of("error", "Date parameter is required (format: YYYY-MM-DD)"));
                return;
            }

            LocalDate date = LocalDate.parse(dateStr);
            List<TimeSlot> slots = reservationService.getAvailability(id, date);
            ctx.json(slots);
        } catch (NumberFormatException e) {
            ctx.status(400).json(Map.of("error", "Invalid room ID"));
        } catch (IllegalArgumentException e) {
            ctx.status(400).json(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error: " + e.getMessage()));
        }
    }
}
