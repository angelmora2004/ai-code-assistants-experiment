package com.dificil.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QueueEntryDto {
    private Long queueId;
    private Long position;
    private Boolean admitted;
    private Instant admittedAt;
    private Instant expiresAt;
}
