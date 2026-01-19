
package com.boleteria.repository;

import com.boleteria.entity.Seat;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface SeatRepository extends JpaRepository<Seat, UUID> {

    /**
     * Busca una lista de asientos por sus IDs y aplica un bloqueo pesimista.
     * Esto es crucial para evitar que dos transacciones intenten reservar los mismos asientos simultáneamente.
     * @param seatIds Lista de IDs de asientos.
     * @return Lista de entidades Seat.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Seat s WHERE s.id IN :seatIds")
    List<Seat> findByIdsWithLock(@Param("seatIds") List<UUID> seatIds);
}
