
package com.boleteria.dto;

import com.boleteria.entity.Event;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EventDetailDto {
    private UUID id;
    private String name;
    private String description;
    private LocalDateTime date;
    private String location;
    private List<SeatDto> seats;

    public static EventDetailDto fromEntity(Event event) {
        List<SeatDto> seatDTOs = event.getSeats().stream()
                .map(SeatDto::fromEntity)
                .collect(Collectors.toList());

        return new EventDetailDto(
                event.getId(),
                event.getName(),
                event.getDescription(),
                event.getDate(),
                event.getLocation(),
                seatDTOs);
    }
}
