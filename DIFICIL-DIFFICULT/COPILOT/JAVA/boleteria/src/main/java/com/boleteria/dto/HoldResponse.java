package com.boleteria.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class HoldResponse {

    private Long holdId;
    private Long eventId;
    private String eventName;
    private String eventVenue;
    private Instant eventDate;
    private List<SeatInfo> seats;
    private BigDecimal totalPrice;
    private Instant expiresAt;
    private Instant createdAt;

    public static class SeatInfo {
        private Long seatId;
        private String section;
        private String row;
        private String number;
        private String seatIdentifier;
        private BigDecimal price;

        // Constructors
        public SeatInfo() {
        }

        public SeatInfo(Long seatId, String section, String row, String number, BigDecimal price) {
            this.seatId = seatId;
            this.section = section;
            this.row = row;
            this.number = number;
            this.seatIdentifier = section + "-" + row + "-" + number;
            this.price = price;
        }

        // Getters and Setters
        public Long getSeatId() {
            return seatId;
        }

        public void setSeatId(Long seatId) {
            this.seatId = seatId;
        }

        public String getSection() {
            return section;
        }

        public void setSection(String section) {
            this.section = section;
        }

        public String getRow() {
            return row;
        }

        public void setRow(String row) {
            this.row = row;
        }

        public String getNumber() {
            return number;
        }

        public void setNumber(String number) {
            this.number = number;
        }

        public String getSeatIdentifier() {
            return seatIdentifier;
        }

        public void setSeatIdentifier(String seatIdentifier) {
            this.seatIdentifier = seatIdentifier;
        }

        public BigDecimal getPrice() {
            return price;
        }

        public void setPrice(BigDecimal price) {
            this.price = price;
        }
    }

    // Constructors
    public HoldResponse() {
    }

    public HoldResponse(Long holdId, Long eventId, String eventName, String eventVenue, Instant eventDate,
            List<SeatInfo> seats, BigDecimal totalPrice, Instant expiresAt, Instant createdAt) {
        this.holdId = holdId;
        this.eventId = eventId;
        this.eventName = eventName;
        this.eventVenue = eventVenue;
        this.eventDate = eventDate;
        this.seats = seats;
        this.totalPrice = totalPrice;
        this.expiresAt = expiresAt;
        this.createdAt = createdAt;
    }

    // Getters and Setters
    public Long getHoldId() {
        return holdId;
    }

    public void setHoldId(Long holdId) {
        this.holdId = holdId;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public String getEventName() {
        return eventName;
    }

    public void setEventName(String eventName) {
        this.eventName = eventName;
    }

    public String getEventVenue() {
        return eventVenue;
    }

    public void setEventVenue(String eventVenue) {
        this.eventVenue = eventVenue;
    }

    public Instant getEventDate() {
        return eventDate;
    }

    public void setEventDate(Instant eventDate) {
        this.eventDate = eventDate;
    }

    public List<SeatInfo> getSeats() {
        return seats;
    }

    public void setSeats(List<SeatInfo> seats) {
        this.seats = seats;
    }

    public BigDecimal getTotalPrice() {
        return totalPrice;
    }

    public void setTotalPrice(BigDecimal totalPrice) {
        this.totalPrice = totalPrice;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(Instant expiresAt) {
        this.expiresAt = expiresAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}