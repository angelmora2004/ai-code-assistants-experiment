// API Base URL
const API_URL = "http://localhost:3000/api";

// Global State
let currentUser = null;
let currentPage = "login";
let roomsData = { data: [], pagination: {} };
let reservationsData = { data: [], pagination: {} };
let currentFilters = {};

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
  initializeApp();
  setupEventListeners();
});

async function initializeApp() {
  // Check if user is logged in
  try {
    const response = await fetch(`${API_URL}/auth/me`, {
      credentials: "include",
    });

    if (response.ok) {
      currentUser = await response.json();
      updateNavigation();
      navigateTo("rooms");
    } else {
      navigateTo("login");
    }
  } catch (error) {
    console.error("Error checking auth:", error);
    navigateTo("login");
  }
}

// Event Listeners
function setupEventListeners() {
  // Navigation
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const page = e.target.dataset.page;
      if (page) navigateTo(page);
    });
  });

  // Logout
  document.getElementById("navLogout").addEventListener("click", handleLogout);

  // Auth tabs
  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", (e) => {
      const tabName = e.target.dataset.tab;
      switchAuthTab(tabName);
    });
  });

  // Auth forms
  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  document
    .getElementById("registerForm")
    .addEventListener("submit", handleRegister);

  // Room filters
  document
    .getElementById("applyFilters")
    .addEventListener("click", applyRoomFilters);
  document
    .getElementById("clearFilters")
    .addEventListener("click", clearRoomFilters);

  // Reservation form
  document
    .getElementById("reservationForm")
    .addEventListener("submit", handleCreateReservation);

  // Admin
  document
    .getElementById("addRoomBtn")
    .addEventListener("click", () => openRoomFormModal());
  document
    .getElementById("roomForm")
    .addEventListener("submit", handleSaveRoom);

  // Modal close buttons
  document.querySelectorAll(".modal .close").forEach((closeBtn) => {
    closeBtn.addEventListener("click", () => {
      closeBtn.closest(".modal").classList.remove("active");
    });
  });

  // Close modal on outside click
  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        modal.classList.remove("active");
      }
    });
  });

  // Date input validation
  const reservationDate = document.getElementById("reservationDate");
  if (reservationDate) {
    const today = new Date().toISOString().split("T")[0];
    reservationDate.setAttribute("min", today);
  }
}

// Navigation
function navigateTo(page) {
  // Hide all pages
  document.querySelectorAll(".page").forEach((p) => (p.style.display = "none"));

  // Show selected page
  const pageElement = document.getElementById(`${page}Page`);
  if (pageElement) {
    pageElement.style.display = "block";
    currentPage = page;

    // Load page data
    switch (page) {
      case "rooms":
        loadRooms();
        break;
      case "reservations":
        loadMyReservations();
        break;
      case "admin":
        loadAdminRooms();
        break;
    }
  }
}

function updateNavigation() {
  if (currentUser) {
    document.getElementById("navLogin").style.display = "none";
    document.getElementById("navLogout").style.display = "block";
    document.getElementById("navReservations").style.display = "block";

    if (currentUser.role === "ADMIN") {
      document.getElementById("navAdmin").style.display = "block";
    }
  } else {
    document.getElementById("navLogin").style.display = "block";
    document.getElementById("navLogout").style.display = "none";
    document.getElementById("navReservations").style.display = "none";
    document.getElementById("navAdmin").style.display = "none";
  }
}

// Auth Functions
function switchAuthTab(tabName) {
  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.classList.remove("active");
  });
  document.querySelectorAll(".auth-form").forEach((form) => {
    form.style.display = "none";
  });

  document.querySelector(`[data-tab="${tabName}"]`).classList.add("active");
  document.getElementById(`${tabName}Form`).style.display = "block";
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;
  const errorDiv = document.getElementById("loginError");

  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (response.ok) {
      currentUser = data.user;
      updateNavigation();
      navigateTo("rooms");
      e.target.reset();
    } else {
      showError(errorDiv, data.error || "Error al iniciar sesión");
    }
  } catch (error) {
    showError(errorDiv, "Error de conexión");
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById("registerName").value;
  const email = document.getElementById("registerEmail").value;
  const password = document.getElementById("registerPassword").value;
  const role = document.getElementById("registerRole").value;
  const errorDiv = document.getElementById("registerError");

  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name, email, password, role }),
    });

    const data = await response.json();

    if (response.ok) {
      currentUser = data.user;
      updateNavigation();
      navigateTo("rooms");
      e.target.reset();
    } else {
      showError(errorDiv, data.error || "Error al registrarse");
    }
  } catch (error) {
    showError(errorDiv, "Error de conexión");
  }
}

async function handleLogout() {
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });

    currentUser = null;
    updateNavigation();
    navigateTo("login");
  } catch (error) {
    console.error("Error logging out:", error);
  }
}

// Rooms Functions
async function loadRooms(page = 1, filters = {}) {
  const roomsList = document.getElementById("roomsList");
  roomsList.innerHTML =
    '<div class="loading"><div class="spinner"></div></div>';

  try {
    const params = new URLSearchParams({
      page,
      size: 9,
      ...filters,
    });

    const response = await fetch(`${API_URL}/rooms?${params}`, {
      credentials: "include",
    });

    if (response.ok) {
      roomsData = await response.json();
      renderRooms();
      renderRoomsPagination();
    } else {
      roomsList.innerHTML =
        '<div class="empty-state"><h3>Error al cargar las salas</h3></div>';
    }
  } catch (error) {
    console.error("Error loading rooms:", error);
    roomsList.innerHTML =
      '<div class="empty-state"><h3>Error de conexión</h3></div>';
  }
}

function renderRooms() {
  const roomsList = document.getElementById("roomsList");

  if (roomsData.data.length === 0) {
    roomsList.innerHTML =
      '<div class="empty-state"><h3>No se encontraron salas</h3><p>Intenta ajustar los filtros</p></div>';
    return;
  }

  roomsList.innerHTML = roomsData.data
    .map(
      (room) => `
        <div class="room-card" onclick="showRoomDetail(${room.id})">
            <h3>${room.name}</h3>
            <div class="room-info">
                <div class="room-info-item">
                    <span>👥 Capacidad: ${room.capacity} personas</span>
                </div>
                <div class="room-info-item">
                    <span>📍 Estado: ${
                      room.is_available ? "Disponible" : "No disponible"
                    }</span>
                </div>
            </div>
            ${
              room.resources && room.resources.length > 0
                ? `
                <div class="room-resources">
                    ${room.resources
                      .map(
                        (resource) => `
                        <span class="resource-tag">${resource}</span>
                    `
                      )
                      .join("")}
                </div>
            `
                : ""
            }
            <div class="room-actions">
                <button class="btn btn-primary" onclick="event.stopPropagation(); openReservationModal(${
                  room.id
                })">
                    Reservar
                </button>
                <button class="btn btn-secondary" onclick="event.stopPropagation(); showRoomDetail(${
                  room.id
                })">
                    Ver Detalles
                </button>
            </div>
        </div>
    `
    )
    .join("");
}

function renderRoomsPagination() {
  const pagination = document.getElementById("roomsPagination");
  const { page, totalPages, total } = roomsData.pagination;

  if (totalPages <= 1) {
    pagination.innerHTML = "";
    return;
  }

  let paginationHTML = '<div class="pagination">';

  // Previous button
  paginationHTML += `
        <button ${page === 1 ? "disabled" : ""} onclick="loadRooms(${
    page - 1
  }, currentFilters)">
            ← Anterior
        </button>
    `;

  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
      paginationHTML += `
                <button class="${
                  i === page ? "active" : ""
                }" onclick="loadRooms(${i}, currentFilters)">
                    ${i}
                </button>
            `;
    } else if (i === page - 2 || i === page + 2) {
      paginationHTML += "<span>...</span>";
    }
  }

  // Next button
  paginationHTML += `
        <button ${page === totalPages ? "disabled" : ""} onclick="loadRooms(${
    page + 1
  }, currentFilters)">
            Siguiente →
        </button>
    `;

  paginationHTML += `<span class="pagination-info">Total: ${total} salas</span>`;
  paginationHTML += "</div>";

  pagination.innerHTML = paginationHTML;
}

function applyRoomFilters() {
  const search = document.getElementById("searchRooms").value;
  const minCapacity = document.getElementById("minCapacity").value;
  const resource = document.getElementById("resourceFilter").value;

  currentFilters = {};
  if (search) currentFilters.search = search;
  if (minCapacity) currentFilters.minCapacity = minCapacity;
  if (resource) currentFilters.resource = resource;

  loadRooms(1, currentFilters);
}

function clearRoomFilters() {
  document.getElementById("searchRooms").value = "";
  document.getElementById("minCapacity").value = "";
  document.getElementById("resourceFilter").value = "";
  currentFilters = {};
  loadRooms(1);
}

async function showRoomDetail(roomId) {
  const modal = document.getElementById("roomDetailModal");
  const content = document.getElementById("roomDetailContent");

  content.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
  modal.classList.add("active");

  try {
    const response = await fetch(`${API_URL}/rooms/${roomId}`, {
      credentials: "include",
    });

    if (response.ok) {
      const room = await response.json();
      console.log("Room data:", room);

      content.innerHTML = `
                <div class="room-detail">
                    <h3>${room.name}</h3>
                    <div class="room-detail-info">
                        <div class="room-detail-item">
                            <label>Capacidad</label>
                            <span>${room.capacity} personas</span>
                        </div>
                        <div class="room-detail-item">
                            <label>Estado</label>
                            <span>${
                              room.is_available
                                ? "✅ Disponible"
                                : "❌ No disponible"
                            }</span>
                        </div>
                        <div class="room-detail-item">
                            <label>Creada</label>
                            <span>${
                              room.created_at
                                ? new Date(room.created_at).toLocaleDateString()
                                : "N/A"
                            }</span>
                        </div>
                    </div>
                    ${
                      room.resources && room.resources.length > 0
                        ? `
                        <div class="room-detail-resources">
                            <h4>Recursos Disponibles</h4>
                            <div class="room-resources">
                                ${room.resources
                                  .map(
                                    (resource) => `
                                    <span class="resource-tag">${resource}</span>
                                `
                                  )
                                  .join("")}
                            </div>
                        </div>
                    `
                        : ""
                    }
                    <div class="room-detail-actions">
                        <button class="btn btn-primary" onclick="closeModal('roomDetailModal'); openReservationModal(${
                          room.id
                        })">
                            Reservar Sala
                        </button>
                        <button class="btn btn-secondary" onclick="closeModal('roomDetailModal')">
                            Cerrar
                        </button>
                    </div>
                </div>
            `;
    } else {
      content.innerHTML =
        '<div class="empty-state"><h3>Error al cargar los detalles</h3></div>';
    }
  } catch (error) {
    console.error("Error loading room detail:", error);
    content.innerHTML =
      '<div class="empty-state"><h3>Error de conexión</h3></div>';
  }
}

// Reservations Functions
function openReservationModal(roomId) {
  const modal = document.getElementById("reservationModal");
  const roomIdEl = document.getElementById("reservationRoomId");
  const form = document.getElementById("reservationForm");

  if (!modal || !roomIdEl || !form) {
    console.error("Reservation modal elements not found");
    return;
  }

  if (roomIdEl) {
    roomIdEl.value = roomId;
  }
  form.reset();
  modal.classList.add("active");
}

async function handleCreateReservation(e) {
  e.preventDefault();

  // Get elements with null checks
  const roomIdEl = document.getElementById("reservationRoomId");
  const dateEl = document.getElementById("reservationDate");
  const startTimeEl = document.getElementById("reservationStartTime");
  const endTimeEl = document.getElementById("reservationEndTime");
  const purposeEl = document.getElementById("reservationPurpose");
  const errorDiv = document.getElementById("reservationError");

  // Validate all elements exist
  if (!roomIdEl || !dateEl || !startTimeEl || !endTimeEl || !purposeEl) {
    console.error("One or more form elements are missing");
    if (errorDiv) {
      showError(errorDiv, "Error: Elementos del formulario no encontrados");
    }
    return;
  }

  const roomId = roomIdEl.value;
  const date = dateEl.value;
  const startTime = startTimeEl.value;
  const endTime = endTimeEl.value;
  const purpose = purposeEl.value;

  try {
    const response = await fetch(`${API_URL}/reservations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        room_id: parseInt(roomId),
        date,
        start_time: startTime,
        end_time: endTime,
        purpose,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      closeModal("reservationModal");
      showSuccessMessage("Reserva creada exitosamente");
      if (currentPage === "reservations") {
        loadMyReservations();
      }
    } else {
      showError(errorDiv, data.error || "Error al crear la reserva");
    }
  } catch (error) {
    console.error("Error creating reservation:", error);
    showError(errorDiv, "Error de conexión");
  }
}

async function loadMyReservations(page = 1) {
  const reservationsList = document.getElementById("reservationsList");
  reservationsList.innerHTML =
    '<div class="loading"><div class="spinner"></div></div>';

  try {
    const params = new URLSearchParams({ page, size: 10 });
    const response = await fetch(
      `${API_URL}/reservations/my-reservations?${params}`,
      {
        credentials: "include",
      }
    );

    if (response.ok) {
      reservationsData = await response.json();
      renderReservations();
      renderReservationsPagination();
    } else {
      reservationsList.innerHTML =
        '<div class="empty-state"><h3>Error al cargar las reservas</h3></div>';
    }
  } catch (error) {
    console.error("Error loading reservations:", error);
    reservationsList.innerHTML =
      '<div class="empty-state"><h3>Error de conexión</h3></div>';
  }
}

function renderReservations() {
  const reservationsList = document.getElementById("reservationsList");

  if (reservationsData.data.length === 0) {
    reservationsList.innerHTML =
      '<div class="empty-state"><h3>No tienes reservas</h3><p>Comienza reservando una sala</p></div>';
    return;
  }

  reservationsList.innerHTML = reservationsData.data
    .map(
      (reservation) => `
        <div class="reservation-card">
            <div class="reservation-header">
                <h3>${reservation.room_name}</h3>
                <span class="status-badge status-${reservation.status.toLowerCase()}">
                    ${getStatusText(reservation.status)}
                </span>
            </div>
            <div class="reservation-details">
                <div class="reservation-detail">
                    <label>Fecha</label>
                    <span>${new Date(
                      reservation.date
                    ).toLocaleDateString()}</span>
                </div>
                <div class="reservation-detail">
                    <label>Hora de inicio</label>
                    <span>${reservation.start_time}</span>
                </div>
                <div class="reservation-detail">
                    <label>Hora de fin</label>
                    <span>${reservation.end_time}</span>
                </div>
                <div class="reservation-detail">
                    <label>Propósito</label>
                    <span>${reservation.purpose}</span>
                </div>
            </div>
            ${
              reservation.status === "PENDING" ||
              reservation.status === "CONFIRMED"
                ? `
                <div class="room-actions">
                    <button class="btn btn-danger" onclick="cancelReservation(${reservation.id})">
                        Cancelar Reserva
                    </button>
                </div>
            `
                : ""
            }
        </div>
    `
    )
    .join("");
}

function renderReservationsPagination() {
  const pagination = document.getElementById("reservationsPagination");
  const { page, totalPages, total } = reservationsData.pagination;

  if (totalPages <= 1) {
    pagination.innerHTML = "";
    return;
  }

  let paginationHTML = '<div class="pagination">';

  paginationHTML += `
        <button ${page === 1 ? "disabled" : ""} onclick="loadMyReservations(${
    page - 1
  })">
            ← Anterior
        </button>
    `;

  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
      paginationHTML += `
                <button class="${
                  i === page ? "active" : ""
                }" onclick="loadMyReservations(${i})">
                    ${i}
                </button>
            `;
    } else if (i === page - 2 || i === page + 2) {
      paginationHTML += "<span>...</span>";
    }
  }

  paginationHTML += `
        <button ${
          page === totalPages ? "disabled" : ""
        } onclick="loadMyReservations(${page + 1})">
            Siguiente →
        </button>
    `;

  paginationHTML += `<span class="pagination-info">Total: ${total} reservas</span>`;
  paginationHTML += "</div>";

  pagination.innerHTML = paginationHTML;
}

async function cancelReservation(reservationId) {
  if (!confirm("¿Estás seguro de que deseas cancelar esta reserva?")) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/reservations/${reservationId}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (response.ok) {
      showSuccessMessage("Reserva cancelada exitosamente");
      loadMyReservations();
    } else {
      // Try to parse JSON, but handle case where it's not JSON
      let errorMessage = "Error al cancelar la reserva";
      try {
        const data = await response.json();
        errorMessage = data.error || errorMessage;
      } catch (e) {
        console.error("Could not parse error response as JSON");
      }
      showError(document.createElement("div"), errorMessage);
    }
  } catch (error) {
    console.error("Error canceling reservation:", error);
    showError(document.createElement("div"), "Error de conexión");
  }
}

// Admin Functions
async function loadAdminRooms() {
  const roomsList = document.getElementById("adminRoomsList");
  roomsList.innerHTML =
    '<div class="loading"><div class="spinner"></div></div>';

  try {
    const response = await fetch(`${API_URL}/rooms?size=100`, {
      credentials: "include",
    });

    if (response.ok) {
      const data = await response.json();
      renderAdminRooms(data.data);
    } else {
      roomsList.innerHTML =
        '<div class="empty-state"><h3>Error al cargar las salas</h3></div>';
    }
  } catch (error) {
    console.error("Error loading admin rooms:", error);
    roomsList.innerHTML =
      '<div class="empty-state"><h3>Error de conexión</h3></div>';
  }
}

function renderAdminRooms(rooms) {
  const roomsList = document.getElementById("adminRoomsList");

  if (rooms.length === 0) {
    roomsList.innerHTML =
      '<div class="empty-state"><h3>No hay salas registradas</h3><p>Comienza agregando una sala</p></div>';
    return;
  }

  roomsList.innerHTML = rooms
    .map(
      (room) => `
        <div class="admin-room-card">
            <div class="admin-room-info">
                <h3>${room.name}</h3>
                <p>Capacidad: ${room.capacity} personas</p>
                <p>Estado: ${
                  room.is_available ? "Disponible" : "No disponible"
                }</p>
                ${
                  room.resources && room.resources.length > 0
                    ? `
                    <div class="room-resources">
                        ${room.resources
                          .map(
                            (resource) => `
                            <span class="resource-tag">${resource}</span>
                        `
                          )
                          .join("")}
                    </div>
                `
                    : ""
                }
            </div>
            <div class="admin-room-actions">
                <button class="btn btn-secondary" onclick="openRoomFormModal(${
                  room.id
                })">
                    Editar
                </button>
                <button class="btn btn-danger" onclick="deleteRoom(${room.id})">
                    Eliminar
                </button>
            </div>
        </div>
    `
    )
    .join("");
}

function openRoomFormModal(roomId = null) {
  const modal = document.getElementById("roomFormModal");
  const form = document.getElementById("roomForm");
  const title = document.getElementById("roomFormTitle");

  form.reset();
  document.getElementById("roomFormId").value = "";

  if (roomId) {
    title.textContent = "Editar Sala";
    loadRoomForEdit(roomId);
  } else {
    title.textContent = "Agregar Nueva Sala";
  }

  modal.classList.add("active");
}

async function loadRoomForEdit(roomId) {
  try {
    const response = await fetch(`${API_URL}/rooms/${roomId}`, {
      credentials: "include",
    });

    if (response.ok) {
      const room = await response.json();
      document.getElementById("roomFormId").value = room.id;
      document.getElementById("roomName").value = room.name;
      document.getElementById("roomCapacity").value = room.capacity;
      document.getElementById("roomAvailable").checked = room.is_available;
      document.getElementById("roomResources").value = room.resources
        ? room.resources.join(", ")
        : "";
    }
  } catch (error) {
    console.error("Error loading room:", error);
  }
}

async function handleSaveRoom(e) {
  e.preventDefault();
  const roomId = document.getElementById("roomFormId").value;
  const name = document.getElementById("roomName").value;
  const capacity = parseInt(document.getElementById("roomCapacity").value);
  const isAvailable = document.getElementById("roomAvailable").checked;
  const resourcesInput = document.getElementById("roomResources").value;
  const resources = resourcesInput
    ? resourcesInput
        .split(",")
        .map((r) => r.trim())
        .filter((r) => r)
    : [];
  const errorDiv = document.getElementById("roomFormError");

  const roomData = { name, capacity, is_available: isAvailable, resources };

  try {
    const url = roomId ? `${API_URL}/rooms/${roomId}` : `${API_URL}/rooms`;
    const method = roomId ? "PUT" : "POST";

    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(roomData),
    });

    const data = await response.json();

    if (response.ok) {
      closeModal("roomFormModal");
      showSuccessMessage(
        roomId ? "Sala actualizada exitosamente" : "Sala creada exitosamente"
      );
      loadAdminRooms();
    } else {
      showError(errorDiv, data.error || "Error al guardar la sala");
    }
  } catch (error) {
    showError(errorDiv, "Error de conexion");
  }
}

async function deleteRoom(roomId) {
  if (
    !confirm(
      "¿Estás seguro de que deseas eliminar esta sala? Esta acción no se puede deshacer."
    )
  ) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/rooms/${roomId}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (response.ok) {
      showSuccessMessage("Sala eliminada exitosamente");
      loadAdminRooms();
    } else {
      const data = await response.json();
      alert(data.error || "Error al eliminar la sala");
    }
  } catch (error) {
    console.error("Error deleting room:", error);
    alert("Error de conexión");
  }
}

// Utility Functions
function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove("active");
  }
}

function showError(errorDiv, message) {
  errorDiv.textContent = message;
  errorDiv.style.display = "block";
  setTimeout(() => {
    errorDiv.style.display = "none";
  }, 5000);
}

function showSuccessMessage(message) {
  // Create success notification
  const notification = document.createElement("div");
  notification.className = "notification success";
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background-color: #4CAF50;
    color: white;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 9999;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 10px;
    max-width: 400px;
    animation: slideIn 0.3s ease-in;
  `;
  notification.innerHTML = `
    <span style="font-size: 20px;">✓</span>
    <span>${message}</span>
    <button class="notification-close" onclick="this.parentElement.remove()" style="background: none; border: none; color: white; cursor: pointer; font-size: 20px; padding: 0; margin-left: auto;">×</button>
  `;

  document.body.appendChild(notification);

  // Auto remove after 4 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 4000);
}

function getStatusText(status) {
  const statusMap = {
    PENDING: "Pendiente",
    CONFIRMED: "Confirmada",
    CANCELLED: "Cancelada",
    COMPLETED: "Completada",
  };
  return statusMap[status] || status;
}

// Add CSS for notifications dynamically
const style = document.createElement("style");
style.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    }

    .notification.success {
        border-left: 4px solid #10b981;
    }

    .notification-content {
        display: flex;
        align-items: center;
        gap: 1rem;
    }

    .notification-close {
        background: none;
        border: none;
        font-size: 1.5rem;
        cursor: pointer;
        color: #6b7280;
        padding: 0;
        line-height: 1;
    }

    .notification-close:hover {
        color: #374151;
    }

    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    .loading {
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 3rem;
    }

    .spinner {
        width: 40px;
        height: 40px;
        border: 4px solid #f3f4f6;
        border-top: 4px solid #3b82f6;
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }

    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }

    .empty-state {
        text-align: center;
        padding: 3rem;
        color: #6b7280;
    }

    .empty-state h3 {
        margin-bottom: 0.5rem;
        color: #374151;
    }

    .status-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.875rem;
        font-weight: 500;
    }

    .status-pending {
        background-color: #fef3c7;
        color: #92400e;
    }

    .status-confirmed {
        background-color: #d1fae5;
        color: #065f46;
    }

    .status-cancelled {
        background-color: #fee2e2;
        color: #991b1b;
    }

    .status-completed {
        background-color: #e0e7ff;
        color: #3730a3;
    }
`;
document.head.appendChild(style);
