checkAuth();

const urlParams = new URLSearchParams(window.location.search);
const orderId = urlParams.get('id');

async function loadOrder() {
    const container = document.getElementById('order-details');
    
    try {
        const order = await ordersApi.getOrder(orderId);
        
        displayOrder(order);
        
        // Setup stream for real-time updates
        const eventSource = ordersApi.createOrderStream(orderId);
        
        eventSource.addEventListener('PaymentProcessing', (e) => {
            updateOrderStatus('PENDING', 'Procesando pago...');
        });
        
        eventSource.addEventListener('PaymentSucceeded', (e) => {
            const data = JSON.parse(e.data);
            updateOrderStatus('PAID', 'Pago exitoso');
            setTimeout(() => loadOrder(), 1000);
        });
        
        eventSource.addEventListener('PaymentFailed', (e) => {
            updateOrderStatus('FAILED', 'Pago fallido');
            setTimeout(() => loadOrder(), 1000);
        });
        
        eventSource.addEventListener('OrderExpired', (e) => {
            updateOrderStatus('EXPIRED', 'Orden expirada');
            setTimeout(() => loadOrder(), 1000);
        });
        
    } catch (error) {
        container.innerHTML = `<p class="loading">Error: ${error.message}</p>`;
    }
}

function displayOrder(order) {
    const container = document.getElementById('order-details');
    
    let statusClass = 'status-pending';
    if (order.status === 'PAID') statusClass = 'status-paid';
    if (order.status === 'FAILED') statusClass = 'status-failed';
    if (order.status === 'EXPIRED') statusClass = 'status-expired';
    
    container.innerHTML = `
        <h2>Orden #${order.id}</h2>
        <div class="order-status ${statusClass}">${order.status}</div>
        
        <div style="margin-top: 2rem;">
            <h3>Detalles</h3>
            <p><strong>Evento:</strong> ${order.event_name}</p>
            <p><strong>Total:</strong> ${formatPrice(order.total)}</p>
            <p><strong>Creada:</strong> ${formatDateDisplay(order.created_at)}</p>
            ${order.paid_at ? `<p><strong>Pagada:</strong> ${formatDateDisplay(order.paid_at)}</p>` : ''}
        </div>
        
        ${order.seats && order.seats.length > 0 ? `
            <div style="margin-top: 2rem;">
                <h3>Asientos</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem;">
                    ${order.seats.map(seat => `
                        <div style="padding: 1rem; background: #ecf0f1; border-radius: 4px;">
                            <strong>${seat.section}</strong><br>
                            Fila ${seat.row_number}, Asiento ${seat.seat_number}<br>
                            ${formatPrice(seat.price)}
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : ''}
        
        ${order.payments && order.payments.length > 0 ? `
            <div style="margin-top: 2rem;">
                <h3>Intentos de Pago</h3>
                ${order.payments.map(payment => `
                    <p><strong>${payment.status}</strong> - ${formatDateDisplay(payment.created_at)}</p>
                `).join('')}
            </div>
        ` : ''}
        
        ${order.status === 'PENDING' ? `
            <div style="margin-top: 2rem; padding: 1rem; background: #fff3cd; border-radius: 4px;">
                <strong>Procesando pago...</strong>
                <p>Por favor espera mientras procesamos tu pago.</p>
            </div>
        ` : ''}
        
        ${order.status === 'PAID' ? `
            <div style="margin-top: 2rem; padding: 1rem; background: #d4edda; border-radius: 4px; color: #155724;">
                <strong>¡Pago exitoso!</strong>
                <p>Tus entradas han sido confirmadas.</p>
            </div>
        ` : ''}
        
        ${order.status === 'FAILED' ? `
            <div style="margin-top: 2rem; padding: 1rem; background: #f8d7da; border-radius: 4px; color: #721c24;">
                <strong>Pago fallido</strong>
                <p>Hubo un problema con tu pago. Los asientos han sido liberados.</p>
            </div>
        ` : ''}
    `;
}

function updateOrderStatus(status, message) {
    const statusEl = document.querySelector('.order-status');
    if (statusEl) {
        statusEl.className = `order-status status-${status.toLowerCase()}`;
        statusEl.textContent = message || status;
    }
}

loadOrder();
