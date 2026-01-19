package com.copilot_medio.dto;

import java.time.Instant;

public class TimeSlot {
    private Instant start;
    private Instant end;
    private String type; // "occupied" or "free"

    public TimeSlot() {}

    public TimeSlot(Instant start, Instant end, String type) {
        this.start = start;
        this.end = end;
        this.type = type;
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

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }
}
