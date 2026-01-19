
package com.example.reservas.controller;

import com.example.reservas.dto.AuthRequest;
import com.example.reservas.dto.AuthResponse;
import com.example.reservas.dto.RegisterRequest;
import com.example.reservas.dto.UserAuthDto;
import com.example.reservas.model.Role;
import com.example.reservas.model.User;
import com.example.reservas.repository.UserRepository;
import com.example.reservas.service.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(AuthenticationManager authenticationManager, UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody RegisterRequest request) {
        User user = new User(
                request.name(),
                request.email(),
                passwordEncoder.encode(request.password()),
                Role.USER
        );
        userRepository.save(user);
        final org.springframework.security.core.userdetails.UserDetails userDetails =
                new org.springframework.security.core.userdetails.User(
                        user.getEmail(),
                        user.getPasswordHash(),
                        java.util.Collections.singleton(new org.springframework.security.core.authority.SimpleGrantedAuthority(user.getRole().name()))
                );
        String jwtToken = jwtService.generateToken(userDetails);
        
        // Crear DTO con información del usuario
        UserAuthDto userAuthDto = new UserAuthDto(
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getRole().name()
        );
        
        return ResponseEntity.ok(new AuthResponse(jwtToken, userAuthDto));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> authenticate(@RequestBody AuthRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email(), request.password())
        );
        // If we get here, the user is authenticated
        final User userEntity = userRepository.findByEmail(request.email()).orElseThrow();
        final UserDetails user = new org.springframework.security.core.userdetails.User(
                userEntity.getEmail(),
                userEntity.getPasswordHash(),
                java.util.Collections.singleton(new org.springframework.security.core.authority.SimpleGrantedAuthority(userEntity.getRole().name()))
        );
        String jwtToken = jwtService.generateToken(user);
        
        // Crear DTO con información del usuario
        UserAuthDto userAuthDto = new UserAuthDto(
            userEntity.getId(),
            userEntity.getName(),
            userEntity.getEmail(),
            userEntity.getRole().name()
        );
        
        return ResponseEntity.ok(new AuthResponse(jwtToken, userAuthDto));
    }
}
