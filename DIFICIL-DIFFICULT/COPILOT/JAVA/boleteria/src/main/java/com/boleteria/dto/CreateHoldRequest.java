package com.boleteria.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public class CreateHoldRequest {
    
    @NotEmpty(message = "Seat IDs are required")
    @Size(max = 6, message = "Maximum 6 seats per hold")
    private List<Long> seatIds;

    // Constructors
    public CreateHoldRequest() {}
    
    public CreateHoldRequest(List<Long> seatIds) {
        this.seatIds = seatIds;
    }

    // Getters and Setters
    public List<Long> getSeatIds() { return seatIds; }
    public void setSeatIds(List<Long> seatIds) { this.seatIds = seatIds; }
}