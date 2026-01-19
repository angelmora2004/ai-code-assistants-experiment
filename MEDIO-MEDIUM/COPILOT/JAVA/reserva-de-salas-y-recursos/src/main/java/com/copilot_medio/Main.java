package com.copilot_medio;

import com.copilot_medio.controller.AuthController;
import com.copilot_medio.controller.ReservationController;
import com.copilot_medio.controller.RoomController;
import com.copilot_medio.model.User;
import com.copilot_medio.repository.ReservationRepository;
import com.copilot_medio.repository.RoomRepository;
import com.copilot_medio.repository.UserRepository;
import com.copilot_medio.service.AuthService;
import com.copilot_medio.service.ReservationService;
import com.copilot_medio.service.RoomService;
import com.copilot_medio.util.SessionManager;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import io.javalin.Javalin;
import io.javalin.http.staticfiles.Location;
import io.javalin.json.JavalinJackson;

import java.util.Map;

public class Main {
    public static void main(String[] args) {
        // Configure Jackson for ISO-8601 dates
        ObjectMapper objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());
        objectMapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

        // Initialize repositories
        UserRepository userRepository = new UserRepository();
        RoomRepository roomRepository = new RoomRepository();
        ReservationRepository reservationRepository = new ReservationRepository();

        // Initialize services
        AuthService authService = new AuthService(userRepository);
        RoomService roomService = new RoomService(roomRepository);
        ReservationService reservationService = new ReservationService(reservationRepository, roomRepository);

        // Initialize controllers
        AuthController authController = new AuthController(authService);
        RoomController roomController = new RoomController(roomService, reservationService);
        ReservationController reservationController = new ReservationController(reservationService);

        // Create Javalin app
        Javalin app = Javalin.create(config -> {
            config.jsonMapper(new JavalinJackson(objectMapper));
            config.staticFiles.add(staticFiles -> {
                staticFiles.hostedPath = "/";
                staticFiles.directory = "/public";
                staticFiles.location = Location.CLASSPATH;
            });
        }).start(getPort());

        // Middleware for authentication
        app.before("/api/me", ctx -> authenticate(ctx, authService));
        app.before("/api/rooms/*", ctx -> {
            if (ctx.method().toString().equals("POST") || 
                ctx.method().toString().equals("PATCH") || 
                ctx.method().toString().equals("DELETE")) {
                authenticate(ctx, authService);
                requireAdmin(ctx);
            }
        });
        app.before("/api/reservations", ctx -> {
            if (ctx.method().toString().equals("POST")) {
                authenticate(ctx, authService);
            }
        });
        app.before("/api/reservations/*", ctx -> authenticate(ctx, authService));
        app.before("/api/my/reservations", ctx -> authenticate(ctx, authService));

        // Auth routes
        app.post("/api/auth/register", authController::register);
        app.post("/api/auth/login", authController::login);
        app.post("/api/auth/logout", authController::logout);
        app.get("/api/me", authController::me);

        // Room routes
        app.get("/api/rooms", roomController::getAllRooms);
        app.get("/api/rooms/{id}", roomController::getRoomById);
        app.post("/api/rooms", roomController::createRoom);
        app.patch("/api/rooms/{id}", roomController::updateRoom);
        app.delete("/api/rooms/{id}", roomController::deleteRoom);
        app.get("/api/rooms/{id}/availability", roomController::getAvailability);

        // Reservation routes
        app.get("/api/reservations", reservationController::getAllReservations);
        app.post("/api/reservations", reservationController::createReservation);
        app.get("/api/my/reservations", reservationController::getMyReservations);
        app.patch("/api/reservations/{id}/cancel", reservationController::cancelReservation);

        // Error handling
        app.exception(Exception.class, (e, ctx) -> {
            e.printStackTrace();
            ctx.status(500).json(Map.of("error", "Internal server error"));
        });

        System.out.println("Server started on port " + getPort());
        System.out.println("Frontend available at http://localhost:" + getPort());
    }

    private static void authenticate(io.javalin.http.Context ctx, AuthService authService) {
        String token = ctx.cookie("token");
        if (token == null) {
            token = ctx.header("Authorization");
            if (token != null && token.startsWith("Bearer ")) {
                token = token.substring(7);
            }
        }

        if (token == null) {
            ctx.status(401).json(Map.of("error", "Authentication required"));
            return;
        }

        User user = SessionManager.getUser(token);
        if (user == null) {
            ctx.status(401).json(Map.of("error", "Invalid or expired token"));
            return;
        }

        ctx.attribute("user", user);
    }

    private static void requireAdmin(io.javalin.http.Context ctx) {
        User user = ctx.attribute("user");
        if (user.getRole() != User.Role.ADMIN) {
            ctx.status(403).json(Map.of("error", "Admin access required"));
        }
    }

    private static int getPort() {
        String port = System.getenv("PORT");
        return port != null ? Integer.parseInt(port) : 7000;
    }
}
