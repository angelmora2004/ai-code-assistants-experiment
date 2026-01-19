// API client
const API_URL = window.location.origin;

const api = {
    async request(endpoint, options = {}) {
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
            console.log(`Token found for ${endpoint}, adding Authorization header`);
        } else {
            console.warn('No token found in localStorage for request to:', endpoint);
            console.warn('localStorage contents:', {
                token: localStorage.getItem('token'),
                user: localStorage.getItem('user')
            });
        }

        console.log('Making request to:', endpoint, 'with headers:', { 
            'Content-Type': headers['Content-Type'],
            'Authorization': token ? 'Bearer ***' : 'none',
            'hasToken': !!token
        });

        // Log the actual headers being sent (for debugging)
        if (endpoint.includes('/admin/')) {
            console.log('ADMIN REQUEST DEBUG:', {
                endpoint,
                hasToken: !!token,
                tokenLength: token ? token.length : 0,
                authorizationHeader: headers['Authorization'] ? 'Bearer ***' : 'MISSING',
                allHeaders: Object.keys(headers)
            });
        }

        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers
        });

        // Parse response as JSON if possible
        let data;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            data = await response.json();
        } else {
            // If not JSON, try to get text
            const text = await response.text();
            try {
                data = JSON.parse(text);
            } catch {
                data = { error: text || 'Request failed' };
            }
        }

        if (response.status === 401) {
            console.error('401 Unauthorized - Token may be missing or invalid');
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            if (!window.location.pathname.includes('login') && !window.location.pathname.includes('register')) {
                window.location.href = '/login';
            }
            throw new Error(data.error || 'Unauthorized');
        }

        if (!response.ok) {
            console.error('Request failed:', response.status, data);
            throw new Error(data.error || 'Request failed');
        }

        return data;
    },

    async get(endpoint) {
        return this.request(endpoint);
    },

    async post(endpoint, body, headers = {}) {
        return this.request(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify(body)
        });
    },

    async put(endpoint, body) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(body)
        });
    },

    async delete(endpoint) {
        return this.request(endpoint, {
            method: 'DELETE'
        });
    },

    // SSE stream
    createEventSource(endpoint) {
        const token = localStorage.getItem('token');
        const url = token ? `${API_URL}${endpoint}` : `${API_URL}${endpoint}`;
        return new EventSource(url);
    }
};

// Auth API
const authApi = {
    async register(name, email, password) {
        const data = await api.post('/auth/register', { name, email, password });
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        return data;
    },

    async login(email, password) {
        const data = await api.post('/auth/login', { email, password });
        if (data.token) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            console.log('Token saved to localStorage:', !!localStorage.getItem('token'));
        } else {
            console.error('No token received from login response');
        }
        return data;
    },

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    },

    getUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    },

    isAuthenticated() {
        return !!localStorage.getItem('token');
    }
};

// Events API
const eventsApi = {
    async getEvents() {
        return api.get('/events');
    },

    async getEvent(id) {
        return api.get(`/events/${id}`);
    },

    async getEventSeats(id) {
        return api.get(`/events/${id}/seats`);
    },

    createEventStream(id) {
        return api.createEventSource(`/events/${id}/stream`);
    },

    async createHold(eventId, seatIds, queueToken = null) {
        return api.post(`/events/${eventId}/holds`, { seatIds, queueToken });
    }
};

// Holds API
const holdsApi = {
    async getHold(id) {
        return api.get(`/holds/${id}`);
    },

    async releaseHold(id) {
        return api.delete(`/holds/${id}`);
    }
};

// Orders API
const ordersApi = {
    async createOrder(holdId) {
        const idempotencyKey = `${Date.now()}-${Math.random()}`;
        return api.post('/orders', { holdId }, {
            'X-Idempotency-Key': idempotencyKey
        });
    },

    async getOrder(id) {
        return api.get(`/orders/${id}`);
    },

    async getUserOrders() {
        return api.get('/orders/user/me');
    },

    createOrderStream(id) {
        return api.createEventSource(`/orders/${id}/stream`);
    }
};

// Queue API
const queueApi = {
    async enterQueue(eventId) {
        return api.post(`/queue/events/${eventId}/enter`);
    },

    async getQueueStatus(id) {
        return api.get(`/queue/${id}`);
    },

    createQueueStream(id) {
        return api.createEventSource(`/queue/${id}/stream`);
    }
};

// Admin API
const adminApi = {
    // Venues
    async getVenues() {
        console.log('adminApi.getVenues() called');
        const token = localStorage.getItem('token');
        console.log('Token available for admin request:', !!token);
        return api.get('/admin/venues');
    },

    async createVenue(name, layout) {
        return api.post('/admin/venues', { name, layout });
    },

    async deleteVenue(id) {
        return api.delete(`/admin/venues/${id}`);
    },

    // Events
    async createEvent(venueId, name, startAt, highDemand, pricingTiers) {
        return api.post('/admin/events', {
            venueId,
            name,
            startAt,
            highDemand,
            pricingTiers
        });
    },

    async updateEvent(id, updates) {
        return api.put(`/admin/events/${id}`, updates);
    },

    async deleteEvent(id) {
        return api.delete(`/admin/events/${id}`);
    }
};
