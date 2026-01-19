// API Base URL
const API_BASE_URL = "http://localhost:8080";

// Global state
const AppState = {
  user: null,
  token: localStorage.getItem("authToken"),
  selectedSeats: [],
  currentEvent: null,
  ttlTimer: null,
};

// Utility functions
const Utils = {
  formatDateTime: (dateTime) => {
    return new Date(dateTime).toLocaleString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  },

  formatPrice: (price) => {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "USD",
    }).format(price);
  },

  showAlert: (message, type = "info") => {
    const alertDiv = document.createElement("div");
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;

    const container = document.querySelector(".container");
    container.insertBefore(alertDiv, container.firstChild);

    setTimeout(() => {
      alertDiv.remove();
    }, 5000);
  },

  showLoading: (element) => {
    element.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
            </div>
        `;
  },

  generateIdempotencyKey: () => {
    return "key_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
  },
};

// API Service
const API = {
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };

    if (AppState.token) {
      config.headers.Authorization = `Bearer ${AppState.token}`;
    }

    try {
      const response = await fetch(url, config);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error("API Error:", error);
      throw error;
    }
  },

  // Auth endpoints
  async login(credentials) {
    const response = await this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });

    if (response.token) {
      AppState.token = response.token;
      AppState.user = response.user;
      localStorage.setItem("authToken", response.token);
    }

    return response;
  },

  async register(userData) {
    return await this.request("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  },

  logout() {
    AppState.token = null;
    AppState.user = null;
    localStorage.removeItem("authToken");
  },

  // Events endpoints
  async getEvents() {
    return await this.request("/events");
  },

  async getEvent(eventId) {
    return await this.request(`/events/${eventId}`);
  },

  async getEventSeats(eventId) {
    return await this.request(`/events/${eventId}/seats`);
  },

  // Hold endpoints
  async createHold(eventId, seatIds) {
    const idempotencyKey = Utils.generateIdempotencyKey();
    return await this.request("/holds", {
      method: "POST",
      headers: {
        "X-Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        eventId,
        seatIds,
      }),
    });
  },

  async getHold(holdId) {
    return await this.request(`/holds/${holdId}`);
  },

  // Order endpoints
  async createOrder(holdId) {
    return await this.request("/orders", {
      method: "POST",
      body: JSON.stringify({ holdId }),
    });
  },

  async getOrder(orderId) {
    return await this.request(`/orders/${orderId}`);
  },

  // Queue endpoints
  async joinQueue(eventId) {
    return await this.request("/queue/join", {
      method: "POST",
      body: JSON.stringify({ eventId }),
    });
  },

  async getQueuePosition(eventId) {
    return await this.request(`/queue/${eventId}/position`);
  },
};

// SSE (Server-Sent Events) Manager
const SSEManager = {
  eventSource: null,

  connect(eventId) {
    if (this.eventSource) {
      this.eventSource.close();
    }

    const url = `${API_BASE_URL}/events/${eventId}/stream`;
    this.eventSource = new EventSource(url);

    this.eventSource.addEventListener("seat-update", (event) => {
      const seatUpdate = JSON.parse(event.data);
      this.handleSeatUpdate(seatUpdate);
    });

    this.eventSource.addEventListener("order-update", (event) => {
      const orderUpdate = JSON.parse(event.data);
      this.handleOrderUpdate(orderUpdate);
    });

    this.eventSource.onerror = (error) => {
      console.error("SSE Error:", error);
      // Reconnect after 5 seconds
      setTimeout(() => {
        this.connect(eventId);
      }, 5000);
    };
  },

  handleSeatUpdate(update) {
    const seatElement = document.querySelector(
      `[data-seat-id="${update.seatId}"]`
    );
    if (seatElement) {
      seatElement.className = `seat ${update.status.toLowerCase()}`;
      seatElement.setAttribute("data-status", update.status.toLowerCase());
    }
  },

  handleOrderUpdate(update) {
    const orderStatusElement = document.getElementById("orderStatus");
    if (orderStatusElement) {
      orderStatusElement.textContent = update.status;

      const statusIcon = document.getElementById("statusIcon");
      if (statusIcon) {
        statusIcon.className = `status-icon ${update.status.toLowerCase()}`;
      }
    }
  },

  disconnect() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  },
};

// TTL Timer Manager
const TTLTimer = {
  interval: null,
  expirationTime: null,

  start(expirationDateTime) {
    this.expirationTime = new Date(expirationDateTime);

    if (this.interval) {
      clearInterval(this.interval);
    }

    this.interval = setInterval(() => {
      this.updateDisplay();
    }, 1000);

    this.updateDisplay();
  },

  updateDisplay() {
    const now = new Date();
    const timeLeft = this.expirationTime - now;

    if (timeLeft <= 0) {
      this.stop();
      this.onExpired();
      return;
    }

    const minutes = Math.floor(timeLeft / (1000 * 60));
    const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

    const timerElement = document.getElementById("ttlTimer");
    if (timerElement) {
      timerElement.innerHTML = `
                ⏱️ Tiempo restante: ${minutes}:${seconds
        .toString()
        .padStart(2, "0")}
            `;

      // Change color based on time left
      timerElement.className = "ttl-counter";
      if (timeLeft < 2 * 60 * 1000) {
        // Less than 2 minutes
        timerElement.classList.add("warning");
      }
    }
  },

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  },

  onExpired() {
    const timerElement = document.getElementById("ttlTimer");
    if (timerElement) {
      timerElement.innerHTML = "⏰ El tiempo ha expirado";
      timerElement.className = "ttl-counter expired";
    }

    Utils.showAlert(
      "Tu reserva ha expirado. Por favor, selecciona asientos nuevamente.",
      "warning"
    );

    // Clear selected seats
    AppState.selectedSeats = [];

    // Refresh seat map
    if (AppState.currentEvent) {
      loadSeatMap(AppState.currentEvent.id);
    }
  },
};

// Navigation functions
function navigate(page) {
  // Simple client-side routing
  const pages = {
    events: "/events.html",
    login: "/login.html",
    register: "/register.html",
    "admin-events": "/admin-events.html",
    "admin-venues": "/admin-venues.html",
  };

  if (pages[page]) {
    window.location.href = pages[page];
  }
}

// Check authentication
function isAuthenticated() {
  return !!AppState.token;
}

function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = "/login.html";
    return false;
  }
  return true;
}

// Initialize app
function initApp() {
  // Check if user is logged in
  if (AppState.token) {
    // Verify token is still valid by making a test request
    API.request("/auth/me")
      .then((user) => {
        AppState.user = user;
        updateNavigation();
      })
      .catch(() => {
        // Token is invalid, clear it
        API.logout();
        updateNavigation();
      });
  } else {
    updateNavigation();
  }
}

function updateNavigation() {
  const loginLink = document.getElementById("loginLink");
  const registerLink = document.getElementById("registerLink");
  const logoutLink = document.getElementById("logoutLink");
  const adminLink = document.getElementById("adminLink");

  // Get or create user info container
  let userInfoContainer = document.querySelector(".user-info");
  const navLinks =
    document.querySelector(".nav-links") || document.querySelector(".nav");

  if (isAuthenticated()) {
    if (loginLink) loginLink.style.display = "none";
    if (registerLink) registerLink.style.display = "none";
    if (logoutLink) {
      logoutLink.style.display = "block";
      logoutLink.onclick = (e) => {
        e.preventDefault();
        logout();
      };
    }
    if (adminLink && AppState.user?.role === "ADMIN") {
      adminLink.style.display = "block";
    }

    // Add user info display
    if (!userInfoContainer && navLinks && AppState.user) {
      userInfoContainer = document.createElement("li");
      userInfoContainer.className = "user-info";

      const userName = AppState.user.name || AppState.user.email || "Usuario";
      const firstLetter = userName.charAt(0).toUpperCase();
      const isAdmin = AppState.user.role === "ADMIN";

      userInfoContainer.innerHTML = `
                <div class="user-avatar">${firstLetter}</div>
                <span>${userName}</span>
                ${isAdmin ? '<span class="admin-badge">Admin</span>' : ""}
            `;

      // Insert before logout link or at the end
      if (logoutLink && logoutLink.parentElement) {
        navLinks.insertBefore(userInfoContainer, logoutLink.parentElement);
      } else {
        navLinks.appendChild(userInfoContainer);
      }
    }
  } else {
    if (loginLink) loginLink.style.display = "block";
    if (registerLink) registerLink.style.display = "block";
    if (logoutLink) logoutLink.style.display = "none";
    if (adminLink) adminLink.style.display = "none";

    // Remove user info if exists
    if (userInfoContainer) {
      userInfoContainer.remove();
    }
  }
}

function logout() {
  API.logout();
  Utils.showAlert("Sesión cerrada exitosamente", "success");
  window.location.href = "/events.html";
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", initApp);
