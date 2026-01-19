package com.copilot_medio.service;

import com.copilot_medio.dto.RegisterRequest;
import com.copilot_medio.dto.LoginRequest;
import com.copilot_medio.dto.UserResponse;
import com.copilot_medio.model.User;
import com.copilot_medio.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        authService = new AuthService(userRepository);
    }

    @Test
    void testRegister_Success() {
        // Given
        RegisterRequest request = new RegisterRequest("John Doe", "john@example.com", "password123");
        when(userRepository.findByEmail(request.getEmail())).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(1L);
            return user;
        });

        // When
        UserResponse response = authService.register(request);

        // Then
        assertNotNull(response);
        assertEquals("John Doe", response.getName());
        assertEquals("john@example.com", response.getEmail());
        assertEquals("USER", response.getRole());
        verify(userRepository, times(1)).save(any(User.class));
    }

    @Test
    void testRegister_EmailAlreadyExists_ThrowsException() {
        // Given
        RegisterRequest request = new RegisterRequest("John Doe", "john@example.com", "password123");
        User existingUser = new User(1L, "Jane", "john@example.com", "hash", User.Role.USER);
        when(userRepository.findByEmail(request.getEmail())).thenReturn(Optional.of(existingUser));

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            authService.register(request);
        });
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testRegister_InvalidEmail_ThrowsException() {
        // Given
        RegisterRequest request = new RegisterRequest("John Doe", "invalid-email", "password123");

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            authService.register(request);
        });
    }

    @Test
    void testRegister_ShortPassword_ThrowsException() {
        // Given
        RegisterRequest request = new RegisterRequest("John Doe", "john@example.com", "short");

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            authService.register(request);
        });
    }

    @Test
    void testLogin_InvalidCredentials_ThrowsException() {
        // Given
        LoginRequest request = new LoginRequest("john@example.com", "wrongpassword");
        when(userRepository.findByEmail(request.getEmail())).thenReturn(Optional.empty());

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> {
            authService.login(request);
        });
    }
}
