class SSEManager {
    constructor() {
        this.eventSource = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.listeners = {};
    }

    connect(eventId) {
        if (this.eventSource) {
            this.disconnect();
        }

        const token = Storage.getToken();
        const url = `${CONFIG.API_BASE_URL}/sse/events/${eventId}?token=${token}`;

        this.eventSource = new EventSource(url);

        this.eventSource.onopen = () => {
            console.log('SSE connection established');
            this.reconnectAttempts = 0;
        };

        this.eventSource.onerror = (error) => {
            console.error('SSE error:', error);
            this.handleReconnect(eventId);
        };

        this.eventSource.addEventListener('seat-update', (event) => {
            const data = JSON.parse(event.data);
            this.emit('seat-update', data);
        });

        this.eventSource.addEventListener('availability-update', (event) => {
            const data = JSON.parse(event.data);
            this.emit('availability-update', data);
        });
    }

    disconnect() {
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
        }
    }

    handleReconnect(eventId) {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            setTimeout(() => {
                console.log(`Reconnecting... Attempt ${this.reconnectAttempts}`);
                this.connect(eventId);
            }, CONFIG.SSE_RECONNECT_INTERVAL);
        } else {
            Toast.error('No se pudo establecer conexión con el servidor');
        }
    }

        on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    off(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
        }
    }

    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => callback(data));
        }
    }
}

const SSE = new SSEManager();