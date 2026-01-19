
package com.example.reservas.dto;

import java.util.List;

public record RoomDto(
        Long id,
        String name,
        int capacity,
        List<String> resources
) {
}
