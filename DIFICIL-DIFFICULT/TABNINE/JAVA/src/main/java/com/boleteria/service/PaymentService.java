
package com.boleteria.service;

import com.boleteria.dto.PaymentResponse;
import com.boleteria.entity.User;
import com.stripe.exception.StripeException;

import java.util.UUID;

public interface PaymentService {

    /**
     * Procesa una solicitud de pago para una orden existente.
     * Crea un PaymentIntent en Stripe.
     * @param orderId El ID de la orden a pagar.
     * @param user El usuario que realiza el pago.
     * @return Un PaymentResponse con el client_secret para el frontend.
     * @throws StripeException si hay un error con la API de Stripe.
     */
    PaymentResponse processPayment(UUID orderId, User user) throws StripeException;

    /**
     * Maneja los eventos de webhook de Stripe para actualizar el estado de la orden.
     * @param payload El cuerpo de la solicitud del webhook.
     * @param sigHeader La firma del webhook para verificación.
     */
    void handleStripeWebhook(String payload, String sigHeader);
}
