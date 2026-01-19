document.addEventListener('DOMContentLoaded', () => {
    const orderDetailsEl = document.getElementById('order-details');
    const paymentForm = document.getElementById('payment-form');
    const payButton = document.getElementById('pay-button');
    const paymentErrorEl = document.getElementById('payment-error');

    // 1. OBTENER ID DE LA ORDEN Y CARGAR DATOS
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('orderId');

    if (!orderId) {
        orderDetailsEl.innerHTML = '<p class="error-message">No se ha especificado un ID de orden.</p>';
        return;
    }

    fetch(`/api/orders/${orderId}`)
        .then(response => {
            if (!response.ok) {
                throw new Error('La orden no fue encontrada o ha expirado.');
            }
            return response.json();
        })
        .then(order => {
            renderOrderDetails(order);
            payButton.disabled = false; // Habilitar el botón de pago una vez cargada la orden
        })
        .catch(error => {
            console.error('Error fetching order details:', error);
            orderDetailsEl.innerHTML = `<p class="error-message">${error.message}</p>`;
        });

    // 2. RENDERIZAR DETALLES DE LA ORDEN
    function renderOrderDetails(order) {
        const seatsList = order.seats.map(seat => `<li>Asiento ${seat.seatNumber}</li>`).join('');
        
        orderDetailsEl.innerHTML = `
            <p><strong>Evento:</strong> ${order.eventName}</p>
            <p><strong>Asientos Seleccionados:</strong></p>
            <ul>${seatsList}</ul>
            <p><strong>Total a Pagar:</strong> €${order.totalAmount.toFixed(2)}</p>
            <p><strong>Estado:</strong> ${order.status}</p>
        `;
    }

    // 3. MANEJAR EL ENVIO DEL FORMULARIO DE PAGO
    paymentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(paymentForm);
        const paymentData = {
            cardNumber: formData.get('card-number'),
            expiryDate: formData.get('expiry-date'),
            cvv: formData.get('cvv'),
            cardholderName: formData.get('cardholder-name')
        };

        try {
            const response = await fetch(`/api/orders/${orderId}/pay`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(paymentData)
            });

            const result = await response.json();

            if (response.ok) {
                // Éxito en el pago
                window.location.href = `/order-success?orderId=${orderId}`;
            } else {
                // Mostrar error del servidor
                paymentErrorEl.textContent = result.error || 'Error al procesar el pago.';
            }
        } catch (error) {
            // Error de red o excepción
            console.error('Payment error:', error);
            paymentErrorEl.textContent = 'Error de conexión. Inténtalo de nuevo más tarde.';
        }
    });
});