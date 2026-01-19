package com.boleteria.model;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Objects;

@Entity
@Table(name = "seats", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"venue_id", "section", "row", "number"})
})
public class Seat {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "venue_id", nullable = false)
    @JsonBackReference
    private Venue venue;
    
    @NotBlank
    @Size(max = 50)
    @Column(nullable = false)
    private String section;
    
    @NotBlank
    @Size(max = 10)
    @Column(nullable = false)
    private String row;
    
    @NotBlank
    @Size(max = 10)
    @Column(nullable = false)
    private String number;
    
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    // Constructors
    public Seat() {}
    
    public Seat(Venue venue, String section, String row, String number) {
        this.venue = venue;
        this.section = section;
        this.row = row;
        this.number = number;
    }

    // PrePersist
    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Venue getVenue() { return venue; }
    public void setVenue(Venue venue) { this.venue = venue; }

    public String getSection() { return section; }
    public void setSection(String section) { this.section = section; }

    public String getRow() { return row; }
    public void setRow(String row) { this.row = row; }

    public String getNumber() { return number; }
    public void setNumber(String number) { this.number = number; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    // Helper method to get seat identifier
    public String getSeatIdentifier() {
        return section + "-" + row + "-" + number;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Seat seat = (Seat) o;
        return Objects.equals(id, seat.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }

    @Override
    public String toString() {
        return "Seat{" +
                "id=" + id +
                ", section='" + section + '\'' +
                ", row='" + row + '\'' +
                ", number='" + number + '\'' +
                '}';
    }
}