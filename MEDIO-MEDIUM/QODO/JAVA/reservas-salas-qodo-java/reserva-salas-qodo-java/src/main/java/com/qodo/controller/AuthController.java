package com.qodo.controller;

import com.qodo.dto.AuthDtos;
import com.qodo.model.Role;
import com.qodo.model.User;
import com.qodo.security.JwtService;
import com.qodo.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserService userService;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthController(UserService userService, AuthenticationManager authenticationManager, JwtService jwtService) {
        this.userService = userService;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthDtos.AuthResponse> register(@Valid @RequestBody AuthDtos.RegisterRequest req) {
        User u = userService.register(req.name(), req.email(), req.password(), Role.USER);
        String token = jwtService.generateToken(u, Map.of("role", u.getRole().name(), "name", u.getName()));
        return ResponseEntity.ok(new AuthDtos.AuthResponse(token, u.getName(), u.getEmail(), u.getRole()));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthDtos.AuthResponse> login(@Valid @RequestBody AuthDtos.LoginRequest req) {
        Authentication auth = authenticationManager
                .authenticate(new UsernamePasswordAuthenticationToken(req.email(), req.password()));
        SecurityContextHolder.getContext().setAuthentication(auth);
        User u = (User) auth.getPrincipal();
        String token = jwtService.generateToken(u, Map.of("role", u.getRole().name(), "name", u.getName()));
        return ResponseEntity.ok(new AuthDtos.AuthResponse(token, u.getName(), u.getEmail(), u.getRole()));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        // Stateless: el cliente simplemente descarta el token
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me() {
        User u = (User) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return ResponseEntity.ok(Map.of(
                "id", u.getId(),
                "name", u.getName(),
                "email", u.getEmail(),
                "role", u.getRole().name()));
    }
}
