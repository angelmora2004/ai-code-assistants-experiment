class OrderComponent {
    constructor() {
        this.orderDetailsContainer = document.getElementById('orderDetails');
        this.ordersListContainer = document.getElementById('ordersList');
        this.currentOrder = null;
    }

    async showOrderConfirmation(orderId) {
        try {
            app.showLoading();
            this.currentOrder = await orderService.getOrderById(orderId);
            this.renderOrderConfirmation();
        } catch (error) {
            Toast.error('Error al cargar la orden');
            app.showView('eventsView');
        } finally {
            app.hideLoading();
        }
    }

    renderOrderConfirmation() {
        if (!this.currentOrder) return;

        const order = this.currentOrder;
        const total = order.seats.reduce((sum, seat) => sum + seat.price, 0);

        this.orderDetailsContainer.innerHTML = `
            <div class="order-confirmation-card">
                <div class="order-success-icon">✓</div>
                <h2>¡Orden Creada Exitosamente!</h2>
                <p class="order-number">Orden #${order.orderNumber}</p>
                
                <div class="order-details-section">
                    <h3>Detalles del Evento</h3>
                    <div class="order-event-info">
                        <p><strong>${order.event.name}</strong></p>
                        <p>📅 ${new Date(order.event.date).toLocaleDateString('es-ES', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                        })}</p>
                        <p>🕐 ${new Date(order.event.date).toLocaleTimeString('es-ES', {
                            hour: '2-digit',
                            minute: '2-digit'
                        })}</p>
                        <p>📍 ${order.event.venue}</p>
                    </div>
                </div>

                <div class="order-details-section">
                    <h3>Asientos Seleccionados</h3>
                    <div class="order-seats-list">
                        ${order.seats.map(seat => `
                            <div class="order-seat-item">
                                <span>${seat.section} - Fila ${seat.row}, Asiento ${seat.number}</span>
                                <span>$${seat.price}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="order-total">
                    <span>Total a Pagar:</span>
                    <span class="total-amount">$${total}</span>
                </div>

                <div class="order-payment-section">
                    <h3>Información de Pago</h3>
                    <form id="paymentForm">
                        <div class="form-group">
                            <label for="cardNumber">Número de Tarjeta</label>
                            <input type="text" id="cardNumber" placeholder="1234 5678 9012 3456" required maxlength="19">
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="cardExpiry">Vencimiento</label>
                                <input type="text" id="cardExpiry" placeholder="MM/AA" required maxlength="5">
                            </div>
                            <div class="form-group">
                                <label for="cardCvv">CVV</label>
                                <input type="text" id="cardCvv" placeholder="123" required maxlength="3">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="cardName">Nombre en la Tarjeta</label>
                            <input type="text" id="cardName" placeholder="NOMBRE APELLIDO" required>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block">
                            Procesar Pago - $${total}
                        </button>
                    </form>
                </div>

                <div class="order-actions">
                    <button class="btn btn-outline" id="cancelOrderBtn">Cancelar Orden</button>
                </div>
            </div>
        `;

        // Add event listeners
        const paymentForm = document.getElementById('paymentForm');
        if (paymentForm) {
            paymentForm.addEventListener('submit', (e) => this.handlePayment(e));
        }

        const cancelBtn = document.getElementById('cancelOrderBtn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.cancelOrder());
        }

        // Format card number input
        const cardNumberInput = document.getElementById('cardNumber');
        if (cardNumberInput) {
            cardNumberInput.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\s/g, '');
                let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
                e.target.value = formattedValue;
            });
        }

        // Format expiry input
        const cardExpiryInput = document.getElementById('cardExpiry');
        if (cardExpiryInput) {
            cardExpiryInput.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\D/g, '');
                if (value.length >= 2) {
                    value = value.slice(0, 2) + '/' + value.slice(2, 4);
                }
                e.target.value = value;
            });
        }
    }

    async handlePayment(e) {
        e.preventDefault();

        const cardNumber = document.getElementById('cardNumber').value.replace(/\s/g, '');
        const cardExpiry = document.getElementById('cardExpiry').value;
        const cardCvv = document.getElementById('cardCvv').value;
        const cardName = document.getElementById('cardName').value;

        if (!this.validatePaymentData(cardNumber, cardExpiry, cardCvv, cardName)) {
            return;
        }

        try {
            app.showLoading();

            const paymentData = {
                cardNumber,
                cardExpiry,
                cardCvv,
                cardName
            };

            await orderService.processPayment(this.currentOrder._id, paymentData);

            Toast.success('¡Pago procesado exitosamente!');
            
            // Show success message
            this.orderDetailsContainer.innerHTML = `
                <div class="payment-success">
                    <div class="success-icon">✓</div>
                    <h2>¡Pago Exitoso!</h2>
                    <p>Tu orden ha sido confirmada</p>
                    <p class="order-number">Orden #${this.currentOrder.orderNumber}</p>
                    <p>Recibirás un correo de confirmación con tus entradas</p>
                    <div class="success-actions">
                        <button class="btn btn-primary" id="viewMyOrdersBtn">Ver Mis Órdenes</button>
                        <button class="btn btn-outline" id="backToEventsBtn">Volver a Eventos</button>
                    </div>
                </div>
            `;

            // Add listeners
            document.getElementById('viewMyOrdersBtn')?.addEventListener('click', () => {
                app.showMyOrders();
            });

            document.getElementById('backToEventsBtn')?.addEventListener('click', () => {
                app.showView('eventsView');
            });

        } catch (error) {
            Toast.error(error.message || 'Error al procesar el pago');
        } finally {
            app.hideLoading();
        }
    }

    validatePaymentData(cardNumber, cardExpiry, cardCvv, cardName) {
        if (cardNumber.length !== 16) {
            Toast.error('Número de tarjeta inválido');
            return false;
        }

        const expiryParts = cardExpiry.split('/');
        if (expiryParts.length !== 2) {
            Toast.error('Fecha de vencimiento inválida');
            return false;
        }

        const month = parseInt(expiryParts[0]);
        const year = parseInt('20' + expiryParts[1]);
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1;

        if (month < 1 || month > 12) {
            Toast.error('Mes de vencimiento inválido');
            return false;
        }

        if (year < currentYear || (year === currentYear && month < currentMonth)) {
            Toast.error('La tarjeta está vencida');
            return false;
        }

        if (cardCvv.length !== 3) {
            Toast.error('CVV inválido');
            return false;
        }

        if (cardName.trim().length < 3) {
            Toast.error('Nombre en la tarjeta inválido');
            return false;
        }

        return true;
    }

    async cancelOrder() {
        if (!confirm('¿Estás seguro de que deseas cancelar esta orden?')) {
            return;
        }

        try {
            app.showLoading();
            await orderService.cancelOrder(this.currentOrder._id);
            Toast.info('Orden cancelada');
            app.showView('eventsView');         } catch (error) {
            Toast.error('Error al cancelar la orden');
        } finally {
            app.hideLoading();
        }
    }

    async loadMyOrders() {
        try {
            app.showLoading();
            const orders = await orderService.getMyOrders();
            this.renderOrdersList(orders);
        } catch (error) {
            Toast.error('Error al cargar las órdenes');
            this.renderEmptyOrders();
        } finally {
            app.hideLoading();
        }
    }

    renderOrdersList(orders) {
        if (!orders || orders.length === 0) {
            this.renderEmptyOrders();
            return;
        }

        this.ordersListContainer.innerHTML = orders.map(order => this.createOrderCard(order)).join('');
    }

    createOrderCard(order) {
        const total = order.seats.reduce((sum, seat) => sum + seat.price, 0);
        const statusClass = this.getStatusClass(order.status);
        const statusText = this.getStatusText(order.status);

        return `
            <div class="order-card">
                <div class="order-card-header">
                    <div>
                        <h3>${order.event.name}</h3>
                        <p class="order-number">Orden #${order.orderNumber}</p>
                    </div>
                    <span class="order-status ${statusClass}">${statusText}</span>
                </div>
                <div class="order-card-body">
                    <div class="order-card-info">
                        <p>📅 ${new Date(order.event.date).toLocaleDateString('es-ES', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                        })}</p>
                        <p>🕐 ${new Date(order.event.date).toLocaleTimeString('es-ES', {
                            hour: '2-digit',
                            minute: '2-digit'
                        })}</p>
                        <p>📍 ${order.event.venue}</p>
                    </div>
                    <div class="order-card-seats">
                        <p><strong>Asientos:</strong></p>
                        ${order.seats.map(seat => 
                            `<span class="seat-badge">${seat.section} - ${seat.row}${seat.number}</span>`
                        ).join('')}
                    </div>
                    <div class="order-card-footer">
                        <span class="order-total">Total: $${total}</span>
                        <span class="order-date">Creada: ${new Date(order.createdAt).toLocaleDateString('es-ES')}</span>
                    </div>
                </div>
            </div>
        `;
    }

    getStatusClass(status) {
        const statusClasses = {
            'pending': 'status-pending',
            'confirmed': 'status-confirmed',
            'cancelled': 'status-cancelled',
            'expired': 'status-expired'
        };
        return statusClasses[status] || 'status-pending';
    }

    getStatusText(status) {
        const statusTexts = {
            'pending': 'Pendiente',
            'confirmed': 'Confirmada',
            'cancelled': 'Cancelada',
            'expired': 'Expirada'
        };
        return statusTexts[status] || 'Desconocido';
    }

    renderEmptyOrders() {
        this.ordersListContainer.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🎫</div>
                <h3>No tienes órdenes</h3>
                <p>Aún no has realizado ninguna compra</p>
                <button class="btn btn-primary" id="browseEventsBtn">Ver Eventos</button>
            </div>
        `;

        const browseBtn = document.getElementById('browseEventsBtn');
        if (browseBtn) {
            browseBtn.addEventListener('click', () => {
                app.showView('eventsView');
            });
        }
    }
}