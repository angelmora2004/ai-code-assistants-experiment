class QueueComponent {
    constructor() {
        this.container = document.getElementById('queueStatus');
        this.currentEvent = null;
        this.queueSSE = null;
        this.position = null;
        this.queueId = null;
    }

    async joinQueue(eventId) {
        try {
            app.showLoading();
            
            this.currentEvent = await eventService.getEventById(eventId);
            const queueData = await queueService.joinQueue(eventId);
            
            this.queueId = queueData.queueId;
            this.position = queueData.position;
            this.render();
            this.connectToQueue(eventId);
            
        } catch (error) {
            Toast.error('Error al unirse a la cola');
            app.showEventDetail(eventId);
        } finally {
            app.hideLoading();
        }
    }

    render() {
        if (!this.currentEvent) return;

        this.container.innerHTML = `
            <div class="queue-card">
                <div class="queue-header">
                    <h3>${this.currentEvent.name}</h3>
                    <p>Estás en la cola virtual</p>
                </div>
                <div class="queue-position">
                    <div class="position-number">${this.position}</div>
                    <p>Posición en la cola</p>
                                </div>
                <div class="queue-info">
                    <p>Por favor mantén esta ventana abierta. Serás notificado cuando sea tu turno.</p>
                    <div class="queue-spinner">
                        <div class="spinner"></div>
                    </div>
                </div>
                <button class="btn btn-outline btn-block" id="leaveQueueBtn">
                    Salir de la Cola
                </button>
            </div>
        `;

        // Add leave queue listener
        const leaveBtn = document.getElementById('leaveQueueBtn');
        if (leaveBtn) {
            leaveBtn.addEventListener('click', () => this.leaveQueue());
        }
    }

    connectToQueue(eventId) {
        this.queueSSE = queueService.connectToQueue(eventId, {
            onOpen: () => {
                console.log('Connected to queue');
            },
            onPositionUpdate: (data) => {
                this.position = data.position;
                this.updatePosition();
            },
            onAdmitted: (data) => {
                this.handleAdmitted();
            },
            onError: (error) => {
                console.error('Queue SSE error:', error);
                Toast.error('Error en la conexión con la cola');
            }
        });
    }

    updatePosition() {
        const positionElement = document.querySelector('.position-number');
        if (positionElement) {
            positionElement.textContent = this.position;
        }
    }

    handleAdmitted() {
        // Save queue token to sessionStorage so seat selection can use it
        sessionStorage.setItem(`queue_${this.currentEvent.id}`, JSON.stringify({
            queueId: this.queueId,
            admittedAt: new Date().toISOString()
        }));
        
        Toast.success('¡Es tu turno! Puedes seleccionar tus asientos ahora');
        this.cleanup();
        app.showSeatSelection(this.currentEvent.id);
    }

    async leaveQueue() {
        try {
            await queueService.leaveQueue(this.currentEvent.id);
            Toast.info('Has salido de la cola');
            this.cleanup();
            app.showEventDetail(this.currentEvent.id);
        } catch (error) {
            Toast.error('Error al salir de la cola');
        }
    }

    cleanup() {
        if (this.queueSSE) {
            this.queueSSE.close();
            this.queueSSE = null;
        }
        this.currentEvent = null;
        this.position = null;
    }
}