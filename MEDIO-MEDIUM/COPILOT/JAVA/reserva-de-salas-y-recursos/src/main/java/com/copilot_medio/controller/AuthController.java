package com.copilot_medio.controller;

import com.copilot_medio.dto.*;
import com.copilot_medio.model.User;
import com.copilot_medio.service.AuthService;
import com.copilot_medio.util.SessionManager;
import io.javalin.http.Context;

import java.util.Map;

public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    public void register(Context ctx) {
        try {
            RegisterRequest request = ctx.bodyAsClass(RegisterRequest.class);
            UserResponse response = authService.register(request);
            ctx.status(201).json(response);
        } catch (IllegalArgumentException e) {
            ctx.status(400).json(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void login(Context ctx) {
        try {
            LoginRequest request = ctx.bodyAsClass(LoginRequest.class);
            System.out.println("Login attempt for email: " + request.getEmail());

            UserResponse userResponse = authService.login(request);
            System.out.println("Login successful for user: " + userResponse.getId());

            // Get full user to create session
            User user = authService.getUserById(userResponse.getId()).orElseThrow();
            String token = SessionManager.createSession(user);

            ctx.cookie("token", token, 86400); // 24 hours
            ctx.json(Map.of(
                    "user", userResponse,
                    "token", token));
        } catch (IllegalArgumentException e) {
            System.out.println("Login failed: " + e.getMessage());
            ctx.status(401).json(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            System.out.println("Login error: " + e.getClass().getName() + " - " + e.getMessage());
            e.printStackTrace();
            ctx.status(500).json(Map.of("error", "Internal server error"));
        }
    }

    public void logout(Context ctx) {
        String token = ctx.cookie("token");
        if (token != null) {
            SessionManager.removeSession(token);
        }
        ctx.removeCookie("token");
        ctx.status(204);
    }

    public void me(Context ctx) {
        User user = ctx.attribute("user");
        ctx.json(UserResponse.fromUser(user));
    }
}
