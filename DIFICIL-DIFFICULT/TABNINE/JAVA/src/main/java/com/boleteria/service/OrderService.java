
package com.boleteria.service;

import com.boleteria.dto.OrderDetailDto;
import com.boleteria.entity.Order;
import com.boleteria.entity.User;

import java.util.List;
import java.util.UUID;

public interface OrderService {

    /**
     * Crea una nueva orden, reservando temporalmente los asientos especificados.
     * @param eventId El ID del evento.
     * @param seatIds La lista de IDs de los asientos a reservar.
     * @param user El usuario que realiza la orden.
     * @return La entidad Order creada.
     * @throws ResourceNotFoundException si el evento o los asientos no se encuentran.
     * @throws SeatNotAvailableException si alguno de los asientos ya no está disponible.
     */
    Order createOrder(UUID eventId, List<UUID> seatIds, User user);

    /**
     * Busca los detalles de una orden por su ID.
     * @param orderId El ID de la orden.
     * @return Los detalles de la orden.
     * @throws ResourceNotFoundException si la orden no se encuentra.
     */
    OrderDetailDto findOrderDetailsById(UUID orderId);

    /**
     * Obtiene todas las órdenes.
     * @return Lista de todas las órdenes.
     */
    List<Order> findAllOrders();
}
