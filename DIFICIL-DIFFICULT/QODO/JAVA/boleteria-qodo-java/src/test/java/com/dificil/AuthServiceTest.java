package com.dificil;

import com.dificil.entity.*;
import com.dificil.exception.UnauthorizedException;
import com.dificil.repository.UserRepository;
import com.dificil.service.AuthService;
import com.dificil.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private JwtService jwtService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AuthService authService;

    @BeforeEach
    void setUp() {
        // Mockito will automatically inject mocks into authService via @InjectMocks
    }

    @Test
    void testLogin_Success() {
        // Arrange
        String email = "test@example.com";
        String password = "password123";
        String hashedPassword = "$2a$10$mockHashedPassword";

        User user = User.builder()
                .id(1L)
                .name("Test User")
                .email(email)
                .passwordHash(hashedPassword)
                .role(UserRole.USER)
                .build();

        com.dificil.dto.LoginRequest request = new com.dificil.dto.LoginRequest();
        request.setEmail(email);
        request.setPassword(password);

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(password, hashedPassword)).thenReturn(true);
        when(jwtService.generateToken(1L, email, "USER")).thenReturn("test-token");

        // Act
        var response = authService.login(request);

        // Assert
        assertNotNull(response);
        assertEquals("test-token", response.getToken());
        assertEquals(1L, response.getUserId());
    }

    @Test
    void testLogin_InvalidCredentials() {
        // Arrange
        String email = "test@example.com";
        String password = "wrongpassword";
        String hashedPassword = "$2a$10$mockHashedPassword";

        User user = User.builder()
                .id(1L)
                .name("Test User")
                .email(email)
                .passwordHash(hashedPassword)
                .role(UserRole.USER)
                .build();

        com.dificil.dto.LoginRequest request = new com.dificil.dto.LoginRequest();
        request.setEmail(email);
        request.setPassword(password);

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(password, hashedPassword)).thenReturn(false);

        // Act & Assert
        assertThrows(UnauthorizedException.class, () -> authService.login(request));
    }

}
