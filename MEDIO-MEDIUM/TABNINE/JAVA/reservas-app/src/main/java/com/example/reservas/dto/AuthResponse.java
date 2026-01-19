
package com.example.reservas.dto;

public record AuthResponse(String token, UserAuthDto user) {
    public AuthResponse(String token) {
        this(token, null);
    }
}
