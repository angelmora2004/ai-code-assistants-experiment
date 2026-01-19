
package com.boleteria.dto;

import com.boleteria.entity.Event;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EventSummaryDto {
    private UUID id;
    private String name;
    private LocalDateTime date;
    private String location;

    public static EventSummaryDto fromEntity(Event event) {
        return new EventSummaryDto(
                event.getId(),
                event.getName(),
                event.getDate(),
                event.getLocation());
    }
}
