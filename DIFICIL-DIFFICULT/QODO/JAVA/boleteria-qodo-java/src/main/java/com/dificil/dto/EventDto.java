package com.dificil.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventDto {
    private Long eventId;
    private String name;
    private Instant startAt;
    private String status;
    private Boolean highDemand;
    private Long venueId;
    private Integer totalSeats;
    private Integer availableSeats;
    private Integer heldSeats;
    private Integer soldSeats;
    private List<SeatDto> seats;
}
