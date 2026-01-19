// API Configuration
const API_BASE = "http://localhost:8080";

// Global Variables
let authToken = localStorage.getItem("authToken");
let currentUser = null;

// Utility Functions
function showNotification(message, type = "info") {
  const notification = document.createElement("div");
  notification.className = `notification ${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.classList.add("show");
  }, 100);

  setTimeout(() => {
    notification.classList.remove("show");
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 300);
  }, 3000);
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleString();
}

function formatPrice(price) {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
  }).format(price);
}

// API Helper Functions
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    ...options,
    headers: {
      ...options.headers,
      "Content-Type": "application/json",
    },
  };

  // Always try to get token from localStorage if not in memory
  const token = authToken || localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, config);

    if (response.status === 401) {
      // Token expired or invalid
      localStorage.removeItem("authToken");
      authToken = null;
      window.location.href = "/login.html";
      return null;
    }

    // Check if response is JSON before parsing
    const contentType = response.headers.get("content-type");
    let data;
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = { message: text };
    }

    if (!response.ok) {
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error("API Request Error:", error);
    showNotification(error.message, "error");
    throw error;
  }
}

// Authentication Functions
async function login(email, password) {
  try {
    const response = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    if (response && response.token) {
      authToken = response.token;
      localStorage.setItem("authToken", authToken);
      currentUser = response.user;
      showNotification("Login successful!", "success");
      return response;
    }
  } catch (error) {
    showNotification("Login failed: " + error.message, "error");
    throw error;
  }
}

async function register(name, email, password) {
  try {
    const response = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });

    if (response && response.token) {
      authToken = response.token;
      localStorage.setItem("authToken", authToken);
      currentUser = response.user;
      showNotification("Registration successful!", "success");
      return response;
    }
  } catch (error) {
    showNotification("Registration failed: " + error.message, "error");
    throw error;
  }
}

function logout() {
  localStorage.removeItem("authToken");
  authToken = null;
  currentUser = null;
  showNotification("Logged out successfully", "info");
  window.location.href = "/";
}

// Event Functions
async function getEvents() {
  try {
    return await apiRequest("/events");
  } catch (error) {
    showNotification("Failed to load events", "error");
    return [];
  }
}

async function getEvent(eventId) {
  try {
    return await apiRequest(`/events/${eventId}`);
  } catch (error) {
    showNotification("Failed to load event details", "error");
    return null;
  }
}

async function getSeats(eventId) {
  try {
    const response = await apiRequest(`/events/${eventId}/seats`);
    // The endpoint returns {event, seats, pricing, availableSeats, totalSeats}
    // We only need the seats array
    return response.seats || [];
  } catch (error) {
    showNotification("Failed to load seats", "error");
    return [];
  }
}

// Hold Functions
async function createHold(eventId, seatIds) {
  try {
    const idempotencyKey =
      "hold-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);
    return await apiRequest(`/events/${eventId}/holds`, {
      method: "POST",
      headers: {
        "X-Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        eventId: eventId,
        seatIds: seatIds,
      }),
    });
  } catch (error) {
    showNotification("Failed to hold seats: " + error.message, "error");
    throw error;
  }
}

async function getHold(holdId) {
  try {
    return await apiRequest(`/holds/${holdId}`);
  } catch (error) {
    showNotification("Failed to get hold details", "error");
    return null;
  }
}

// Order Functions
async function checkout(holdId, paymentMethod = "CREDIT_CARD") {
  try {
    const idempotencyKey =
      "checkout-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);
    return await apiRequest("/orders/checkout", {
      method: "POST",
      headers: {
        "X-Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        holdId: holdId,
        paymentMethod: paymentMethod,
      }),
    });
  } catch (error) {
    showNotification("Checkout failed: " + error.message, "error");
    throw error;
  }
}

async function getOrder(orderId) {
  try {
    return await apiRequest(`/orders/${orderId}`);
  } catch (error) {
    showNotification("Failed to get order details", "error");
    return null;
  }
}

// Queue Functions
async function joinQueue(eventId) {
  try {
    return await apiRequest(`/queue/${eventId}/join`, {
      method: "POST",
    });
  } catch (error) {
    showNotification("Failed to join queue: " + error.message, "error");
    throw error;
  }
}

async function getQueueStatus(eventId) {
  try {
    return await apiRequest(`/queue/${eventId}/status`);
  } catch (error) {
    showNotification("Failed to get queue status", "error");
    return null;
  }
}

// SSE (Server-Sent Events) Functions
function connectEventStream(eventId, onMessage) {
  // Always reload token from localStorage
  console.log("[connectEventStream] Checking for auth token...");
  console.log(
    "[connectEventStream] localStorage keys:",
    Object.keys(localStorage)
  );
  const token = localStorage.getItem("authToken");
  console.log(
    "[connectEventStream] Token found:",
    token ? "YES (length: " + token.length + ")" : "NO"
  );
  if (!token) {
    console.error("No auth token available for SSE connection");
    return null;
  }

  const eventSource = new EventSource(
    `${API_BASE}/events/${eventId}/stream?token=${token}`
  );

  eventSource.onmessage = function (event) {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (error) {
      console.error("Error parsing SSE message:", error);
    }
  };

  eventSource.onerror = function (error) {
    console.error("SSE connection error:", error);
    showNotification("Lost connection to server. Reconnecting...", "warning");
  };

  return eventSource;
}

function connectOrderStream(orderId, onMessage) {
  // Always reload token from localStorage
  const token = localStorage.getItem("authToken");
  if (!token) {
    console.error("No auth token available for SSE connection");
    return null;
  }

  const eventSource = new EventSource(
    `${API_BASE}/orders/${orderId}/stream?token=${token}`
  );

  eventSource.onmessage = function (event) {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (error) {
      console.error("Error parsing SSE message:", error);
    }
  };

  eventSource.onerror = function (error) {
    console.error("SSE connection error:", error);
    showNotification("Lost connection to server. Reconnecting...", "warning");
  };

  return eventSource;
}

// TTL Counter Function
function startTTLCounter(element, expiresAt, onExpired) {
  const interval = setInterval(() => {
    const now = new Date().getTime();
    const expires = new Date(expiresAt).getTime();
    const timeLeft = expires - now;

    if (timeLeft <= 0) {
      clearInterval(interval);
      element.textContent = "EXPIRED";
      if (onExpired) onExpired();
      return;
    }

    const minutes = Math.floor(timeLeft / (1000 * 60));
    const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

    element.textContent = `${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  }, 1000);

  return interval;
}

// Seat Map Functions
function createSeatMap(container, seats, venue, onSeatSelect) {
  container.innerHTML = "";

  // Create stage
  const stage = document.createElement("div");
  stage.className = "stage";
  stage.textContent = "STAGE";
  container.appendChild(stage);

  // Group seats by section and row
  const sections = {};
  seats.forEach((seat) => {
    if (!sections[seat.section]) {
      sections[seat.section] = {};
    }
    if (!sections[seat.section][seat.row]) {
      sections[seat.section][seat.row] = [];
    }
    sections[seat.section][seat.row].push(seat);
  });

  // Create sections
  Object.keys(sections)
    .sort()
    .forEach((sectionName) => {
      const sectionDiv = document.createElement("div");
      sectionDiv.className = "section";

      const sectionTitle = document.createElement("h3");
      sectionTitle.textContent = sectionName;
      sectionTitle.style.textAlign = "center";
      sectionTitle.style.margin = "1rem 0";
      sectionDiv.appendChild(sectionTitle);

      const sectionGrid = document.createElement("div");
      sectionGrid.className = "seat-grid";

      const section = sections[sectionName];
      const rows = Object.keys(section).sort();
      const maxSeatsInRow = Math.max(...rows.map((row) => section[row].length));

      sectionGrid.style.gridTemplateColumns = `repeat(${maxSeatsInRow}, 1fr)`;

      rows.forEach((rowName) => {
        section[rowName]
          .sort((a, b) => a.seatNumber - b.seatNumber)
          .forEach((seat) => {
            const seatElement = createSeatElement(seat, onSeatSelect);
            sectionGrid.appendChild(seatElement);
          });
      });

      sectionDiv.appendChild(sectionGrid);
      container.appendChild(sectionDiv);
    });

  // Create legend
  createSeatLegend(container);
}

function createSeatElement(seat, onSeatSelect) {
  const seatElement = document.createElement("div");
  seatElement.className = `seat ${seat.status.toLowerCase()}`;
  seatElement.textContent = seat.seatNumber;
  seatElement.dataset.seatId = seat.id;
  seatElement.title = `${seat.section} ${seat.row}-${seat.seatNumber} - $${seat.currentPrice}`;

  if (seat.status === "AVAILABLE") {
    seatElement.addEventListener("click", () => {
      if (onSeatSelect) {
        onSeatSelect(seat);
      }
    });
  }

  return seatElement;
}

function createSeatLegend(container) {
  const legend = document.createElement("div");
  legend.className = "seat-legend";

  const legendItems = [
    { status: "available", label: "Available" },
    { status: "selected", label: "Selected" },
    { status: "occupied", label: "Occupied" },
    { status: "hold", label: "On Hold" },
  ];

  legendItems.forEach((item) => {
    const legendItem = document.createElement("div");
    legendItem.className = "legend-item";

    const legendSeat = document.createElement("div");
    legendSeat.className = `legend-seat seat ${item.status}`;

    const legendLabel = document.createElement("span");
    legendLabel.textContent = item.label;

    legendItem.appendChild(legendSeat);
    legendItem.appendChild(legendLabel);
    legend.appendChild(legendItem);
  });

  container.appendChild(legend);
}

// Form Validation
function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function validatePassword(password) {
  return password.length >= 6;
}

function showFieldError(fieldName, message) {
  const field = document.querySelector(`input[name="${fieldName}"]`);
  const errorElement = field.parentElement.querySelector(".form-error");

  if (errorElement) {
    errorElement.textContent = message;
    errorElement.style.display = "block";
  }

  field.style.borderColor = "#ff4757";
}

function clearFieldError(fieldName) {
  const field = document.querySelector(`input[name="${fieldName}"]`);
  const errorElement = field.parentElement.querySelector(".form-error");

  if (errorElement) {
    errorElement.style.display = "none";
  }

  field.style.borderColor = "#e1e8ed";
}

// Navigation
function updateNavigation() {
  const loginLink = document.getElementById("loginLink");
  const registerLink = document.getElementById("registerLink");
  const logoutLink = document.getElementById("logoutLink");
  const adminLink = document.getElementById("adminLink");

  if (authToken && currentUser) {
    if (loginLink) loginLink.style.display = "none";
    if (registerLink) registerLink.style.display = "none";
    if (logoutLink) {
      logoutLink.style.display = "block";
      logoutLink.textContent = `Logout (${currentUser.name})`;
    }
    if (adminLink && currentUser.role === "ADMIN") {
      adminLink.style.display = "block";
    }
  } else {
    if (loginLink) loginLink.style.display = "block";
    if (registerLink) registerLink.style.display = "block";
    if (logoutLink) logoutLink.style.display = "none";
    if (adminLink) adminLink.style.display = "none";
  }
}

// Initialize
document.addEventListener("DOMContentLoaded", function () {
  // Check if user is already logged in
  if (authToken) {
    // Try to get user info from token or make a request
    // For now, we'll assume the token is valid
    updateNavigation();
  }

  // Set up logout handler
  const logoutLink = document.getElementById("logoutLink");
  if (logoutLink) {
    logoutLink.addEventListener("click", function (e) {
      e.preventDefault();
      logout();
    });
  }
});
