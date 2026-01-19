
package com.boleteria.service;

import com.boleteria.dto.EventDetailDto;
import com.boleteria.dto.EventSummaryDto;
import com.boleteria.entity.Event;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface EventService {
    /**
     * Obtiene una lista resumida de todos los eventos disponibles.
     * @return Lista de EventSummaryDto.
     */
    List<EventSummaryDto> findAllEvents();

    /**
     * Busca un evento por su ID y devuelve todos sus detalles, incluyendo los asientos.
     * @param eventId El ID del evento.
     * @return Los detalles completos del evento.
     * @throws ResourceNotFoundException si el evento no se encuentra.
     */
    EventDetailDto findEventDetailsById(UUID eventId);

    /**
     * Crea un nuevo evento.
     * @param name Nombre del evento.
     * @param description Descripción del evento.
     * @param location Ubicación del evento.
     * @param date Fecha y hora del evento.
     * @return El evento creado.
     */
    Event createEvent(String name, String description, String location, LocalDateTime date);

    /**
     * Actualiza un evento existente.
     * @param id ID del evento a actualizar.
     * @param name Nuevo nombre del evento.
     * @param description Nueva descripción del evento.
     * @param location Nueva ubicación del evento.
     * @param date Nueva fecha y hora del evento.
     * @return El evento actualizado.
     */
    Event updateEvent(UUID id, String name, String description, String location, LocalDateTime date);

    /**
     * Elimina un evento por su ID.
     * @param id ID del evento a eliminar.
     */
    void deleteEvent(UUID id);
}
