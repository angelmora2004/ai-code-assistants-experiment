// API Service
const API = {
  baseURL: "",

  async request(endpoint, options = {}) {
    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Request failed");
      }

      return data;
    } catch (error) {
      throw error;
    }
  },

  // Auth
  async register(name, email, password) {
    return this.request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
  },

  async login(email, password) {
    return this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  async logout() {
    return this.request("/auth/logout", { method: "POST" });
  },

  async me() {
    return this.request("/auth/me");
  },

  // Rooms
  async getRooms(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/rooms${query ? "?" + query : ""}`);
  },

  async getRoom(id) {
    return this.request(`/rooms/${id}`);
  },

  async createRoom(data) {
    return this.request("/rooms", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateRoom(id, data) {
    return this.request(`/rooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteRoom(id) {
    return this.request(`/rooms/${id}`, { method: "DELETE" });
  },

  async getRoomAvailability(id, date) {
    return this.request(`/rooms/${id}/availability?date=${date}`);
  },

  // Reservations
  async createReservation(data) {
    return this.request("/reservations", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async getReservations(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/reservations${query ? "?" + query : ""}`);
  },

  async getMyReservations(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/my/reservations${query ? "?" + query : ""}`);
  },

  async cancelReservation(id) {
    return this.request(`/reservations/${id}/cancel`, { method: "PATCH" });
  },
};
