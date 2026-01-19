package com.copilot_medio.service;

import com.copilot_medio.dto.*;
import com.copilot_medio.model.User;
import com.copilot_medio.repository.UserRepository;
import org.mindrot.jbcrypt.BCrypt;

import java.util.Optional;

public class AuthService {
    private final UserRepository userRepository;

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserResponse register(RegisterRequest request) {
        // Validate input
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Name is required");
        }
        if (request.getEmail() == null || !isValidEmail(request.getEmail())) {
            throw new IllegalArgumentException("Valid email is required");
        }
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters");
        }

        // Check if email already exists
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new IllegalArgumentException("Email already exists");
        }

        // Hash password
        String passwordHash = BCrypt.hashpw(request.getPassword(), BCrypt.gensalt());

        // Create user
        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordHash);
        user.setRole(User.Role.USER); // Default role

        user = userRepository.save(user);
        return UserResponse.fromUser(user);
    }

    public UserResponse login(LoginRequest request) {
        if (request.getEmail() == null || request.getPassword() == null) {
            throw new IllegalArgumentException("Email and password are required");
        }

        System.out.println("Looking up user by email: " + request.getEmail());
        Optional<User> userOpt = userRepository.findByEmail(request.getEmail());
        if (userOpt.isEmpty()) {
            System.out.println("User not found");
            throw new IllegalArgumentException("Invalid credentials");
        }

        User user = userOpt.get();
        System.out.println("User found: " + user.getId() + ", checking password...");
        System.out.println("Password hash from DB: " + user.getPasswordHash().substring(0, 20) + "...");

        if (!BCrypt.checkpw(request.getPassword(), user.getPasswordHash())) {
            System.out.println("Password check failed!");
            throw new IllegalArgumentException("Invalid credentials");
        }

        System.out.println("Password check passed!");
        return UserResponse.fromUser(user);
    }

    public Optional<User> getUserById(Long id) {
        return userRepository.findById(id);
    }

    private boolean isValidEmail(String email) {
        return email.matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    }
}
