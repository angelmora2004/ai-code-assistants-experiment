package com.copilot_medio.dto;

import java.time.Instant;

public class CreateReservationRequest {
    private Long roomId;
    private Instant start;
    private Instant end;

    public CreateReservationRequest() {}

    public CreateReservationRequest(Long roomId, Instant start, Instant end) {
        this.roomId = roomId;
        this.start = start;
        this.end = end;
    }

    public Long getRoomId() {
        return roomId;
    }

    public void setRoomId(Long roomId) {
        this.roomId = roomId;
    }

    public Instant getStart() {
        return start;
    }

    public void setStart(Instant start) {
        this.start = start;
    }

    public Instant getEnd() {
        return end;
    }

    public void setEnd(Instant end) {
        this.end = end;
    }
}
