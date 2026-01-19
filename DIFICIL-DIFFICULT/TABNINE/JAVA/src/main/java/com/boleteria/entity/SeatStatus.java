
package com.boleteria.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "seat_statuses", uniqueConstraints = {
        @UniqueConstraint(columnNames = { "event_id", "seat_id" })
})
@Data
@NoArgsConstructor
public class SeatStatus {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @Column(name = "seat_id")
    private UUID seatId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SeatStatusValue status;

    @Column(name = "hold_id")
    private UUID holdId;

    @Column(name = "order_id")
    private UUID orderId;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Version
    private Long version;

    public enum SeatStatusValue {
        AVAILABLE,
        HELD,
        SOLD
    }

    public SeatStatus(Event event, UUID seatId) {
        this.event = event;
        this.seatId = seatId;
        this.status = SeatStatusValue.AVAILABLE;
    }

    public Seat getSeat() {
        return null;
    }
}
