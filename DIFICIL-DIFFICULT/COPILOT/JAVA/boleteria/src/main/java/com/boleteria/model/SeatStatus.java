package com.boleteria.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.Objects;

@Entity
@Table(name = "seat_status", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"event_id", "seat_id"})
})
public class SeatStatus {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;
    
    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seat_id", nullable = false)
    private Seat seat;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.AVAILABLE;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hold_id")
    private Hold hold;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    private Order order;
    
    @Version
    private Long version = 0L;
    
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
    
    @Column(name = "updated_at")
    private Instant updatedAt;

    public enum Status {
        AVAILABLE, HELD, SOLD
    }

    // Constructors
    public SeatStatus() {}
    
    public SeatStatus(Event event, Seat seat) {
        this.event = event;
        this.seat = seat;
    }

    // PrePersist and PreUpdate
    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        updatedAt = Instant.now();
    }
    
    @PreUpdate
    public void preUpdate() {
        updatedAt = Instant.now();
    }

    // Business methods
    public boolean canBeHeld() {
        return status == Status.AVAILABLE;
    }
    
    public boolean canBeSold() {
        return status == Status.HELD;
    }
    
    public boolean isHeldBy(Hold hold) {
        return status == Status.HELD && Objects.equals(this.hold, hold);
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Event getEvent() { return event; }
    public void setEvent(Event event) { this.event = event; }

    public Seat getSeat() { return seat; }
    public void setSeat(Seat seat) { this.seat = seat; }

    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }

    public Hold getHold() { return hold; }
    public void setHold(Hold hold) { this.hold = hold; }

    public Order getOrder() { return order; }
    public void setOrder(Order order) { this.order = order; }

    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        SeatStatus that = (SeatStatus) o;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }

    @Override
    public String toString() {
        return "SeatStatus{" +
                "id=" + id +
                ", status=" + status +
                ", version=" + version +
                '}';
    }
}