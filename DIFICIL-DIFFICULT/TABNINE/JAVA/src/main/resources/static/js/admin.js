// admin.js - Panel de administración

const API_BASE = "/api";
let token = localStorage.getItem("token");
let user = JSON.parse(localStorage.getItem("user") || "null");

// Verificar autenticación
document.addEventListener("DOMContentLoaded", () => {
  if (!token || user?.role !== "ADMIN") {
    window.location.href = "/auth.html";
    return;
  }

  loadDashboard();

  // Configurar event listener para el formulario
  const eventForm = document.getElementById("event-form");
  if (eventForm) {
    eventForm.addEventListener("submit", handleCreateEvent);
  }
});

async function loadDashboard() {
  try {
    // Cargar eventos
    const eventsResponse = await fetch(`${API_BASE}/events`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const events = await eventsResponse.json();

    // Cargar órdenes (si existe endpoint)
    let orders = [];
    try {
      const ordersResponse = await fetch(`${API_BASE}/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (ordersResponse.ok) {
        orders = await ordersResponse.json();
      }
    } catch (e) {
      console.log("Endpoint de órdenes no disponible");
    }

    // Actualizar estadísticas
    document.getElementById("total-events").textContent = events.length;
    document.getElementById("total-orders").textContent = orders.length;

    const totalRevenue = orders
      .filter((o) => o.status === "CONFIRMED")
      .reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    document.getElementById("total-revenue").textContent =
      "$" + totalRevenue.toFixed(2);

    // Cargar tabla de eventos
    loadEventsTable(events);

    // Cargar tabla de órdenes
    if (orders.length > 0) {
      loadOrdersTable(orders);
    }
  } catch (error) {
    console.error("Error cargando dashboard:", error);
  }
}

function loadEventsTable(events) {
  const tbody = document.getElementById("events-tbody");

  if (events.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="no-data">No hay eventos disponibles</td></tr>';
    return;
  }

  tbody.innerHTML = events
    .map(
      (event) => `
        <tr>
            <td><strong>${event.name}</strong></td>
            <td>${event.location}</td>
            <td>${new Date(event.date).toLocaleDateString("es-ES", {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}</td>
            <td><span class="status-badge" style="background: #51cf66; color: white;">Disponible</span></td>
            <td>
                <button class="btn btn-primary" onclick="viewEvent('${
                  event.id
                }')">Ver Detalles</button>
            </td>
        </tr>
    `
    )
    .join("");
}

function loadOrdersTable(orders) {
  const tbody = document.getElementById("orders-tbody");

  if (orders.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="6" class="no-data">No hay órdenes disponibles</td></tr>';
    return;
  }

  tbody.innerHTML = orders
    .map((order) => {
      const statusClass = `status-${order.status.toLowerCase()}`;
      const statusText =
        {
          PENDING: "Pendiente",
          CONFIRMED: "Confirmada",
          CANCELLED: "Cancelada",
          FAILED: "Fallida",
          EXPIRED: "Expirada",
        }[order.status] || order.status;

      return `
            <tr>
                <td><code>${order.id.substring(0, 8)}...</code></td>
                <td>${order.user?.name || "Desconocido"}</td>
                <td>${order.event?.name || "N/A"}</td>
                <td>$${order.totalPrice?.toFixed(2) || "0.00"}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>${new Date(order.createdAt).toLocaleDateString(
                  "es-ES"
                )}</td>
            </tr>
        `;
    })
    .join("");
}

async function handleCreateEvent(e) {
  e.preventDefault();

  try {
    // Verificar token
    token = localStorage.getItem("token");
    if (!token) {
      alert("❌ Token no encontrado. Por favor inicia sesión nuevamente.");
      window.location.href = "/auth.html";
      return;
    }

    console.log("Token disponible:", token.substring(0, 20) + "...");

    const nameEl = document.getElementById("event-name");
    const locationEl = document.getElementById("event-location");
    const descriptionEl = document.getElementById("event-description");
    const dateEl = document.getElementById("event-date");

    if (!nameEl || !locationEl || !descriptionEl || !dateEl) {
      alert("❌ Error: No se encontraron los campos del formulario");
      return;
    }

    const name = nameEl.value?.trim();
    const location = locationEl.value?.trim();
    const description = descriptionEl.value?.trim();
    const dateInput = dateEl.value;

    if (!name || !location || !description || !dateInput) {
      alert("❌ Por favor completa todos los campos");
      return;
    }

    // Convertir fecha local a ISO
    const date = new Date(dateInput).toISOString();

    console.log("Creando evento:", { name, location, description, date });
    console.log("Headers que se enviarán:", {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token.substring(0, 20)}...`,
    });

    const response = await fetch(`${API_BASE}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, location, description, date }),
    });

    console.log("Response status:", response.status);
    console.log("Response headers:", response.headers);

    if (response.ok) {
      alert("✅ Evento creado exitosamente");
      nameEl.value = "";
      locationEl.value = "";
      descriptionEl.value = "";
      dateEl.value = "";
      loadDashboard();
    } else {
      const errorText = await response.text();
      console.error("Error response:", response.status, errorText);
      alert(
        "❌ Error al crear evento (HTTP " + response.status + "): " + errorText
      );
    }
  } catch (error) {
    console.error("Error en handleCreateEvent:", error);
    alert("Error: " + error.message);
  }
}

function viewEvent(eventId) {
  fetchEventDetails(eventId);
}

async function fetchEventDetails(eventId) {
  try {
    const response = await fetch(`${API_BASE}/events/${eventId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      alert("Error al cargar los detalles del evento");
      return;
    }

    const event = await response.json();
    displayEventModal(event);
  } catch (error) {
    console.error("Error fetching event details:", error);
    alert("Error al obtener detalles del evento: " + error.message);
  }
}

function displayEventModal(event) {
  // Llenar los datos del modal
  document.getElementById("modal-title").textContent =
    "Detalles: " + event.name;
  document.getElementById("detail-name").textContent = event.name;
  document.getElementById("detail-location").textContent = event.location;
  document.getElementById("detail-description").textContent = event.description;

  const eventDate = new Date(event.date);
  document.getElementById("detail-date").textContent =
    eventDate.toLocaleDateString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  // Calcular asientos disponibles y totales
  const totalSeats = event.seats ? event.seats.length : 0;
  const availableSeats = event.seats
    ? event.seats.filter((s) => s.status === "AVAILABLE").length
    : 0;

  document.getElementById("detail-seats").textContent = availableSeats;
  document.getElementById("detail-total-seats").textContent = totalSeats;

  // Guardar ID del evento y evento completo para edición/eliminación
  window.currentEventId = event.id;
  window.currentEvent = event;

  // Mostrar el modal
  document.getElementById("event-modal").style.display = "flex";
}

function closeEventModal() {
  document.getElementById("event-modal").style.display = "none";
}

function enableEditMode() {
  const eventId = window.currentEventId;
  const name = document.getElementById("detail-name").textContent;
  const location = document.getElementById("detail-location").textContent;
  const description = document.getElementById("detail-description").textContent;

  // Poblamos los campos del modal de edición
  document.getElementById("edit-name").value = name;
  document.getElementById("edit-location").value = location;
  document.getElementById("edit-description").value = description;

  // Convertir fecha a formato datetime-local
  // Usar window.currentEvent que contiene toda la info del evento con fecha ISO
  try {
    if (window.currentEvent && window.currentEvent.date) {
      const date = new Date(window.currentEvent.date);
      // Obtener la fecha en zona horaria local en formato datetime-local
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");

      const localDateTimeStr = `${year}-${month}-${day}T${hours}:${minutes}`;
      document.getElementById("edit-date").value = localDateTimeStr;
    }
  } catch (e) {
    console.error("Error parsing date:", e);
  }

  // Mostrar el modal de edición
  document.getElementById("edit-modal").style.display = "flex";
}

function closeEditModal() {
  document.getElementById("edit-modal").style.display = "none";
}

async function saveEventChanges() {
  const eventId = window.currentEventId;
  const name = document.getElementById("edit-name").value.trim();
  const location = document.getElementById("edit-location").value.trim();
  const description = document.getElementById("edit-description").value.trim();
  const dateStr = document.getElementById("edit-date").value;

  if (!name || !location || !description || !dateStr) {
    alert("❌ Por favor completa todos los campos");
    return;
  }

  await updateEvent(eventId, name, location, description, dateStr);
}

async function updateEvent(eventId, name, location, description, dateStr) {
  try {
    // Convertir datetime-local a ISO 8601
    // datetime-local format: "2026-01-08T19:00"
    const date = new Date(dateStr + ":00Z"); // Agregar segundos y Z para UTC

    if (isNaN(date.getTime())) {
      throw new Error("Fecha inválida: " + dateStr);
    }

    const isoDate = date.toISOString();

    const response = await fetch(`${API_BASE}/events/${eventId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name,
        location,
        description,
        date: isoDate,
      }),
    });

    if (response.ok) {
      alert("✅ Evento actualizado exitosamente");
      closeEventModal();
      closeEditModal();
      loadDashboard();
    } else {
      const error = await response.text();
      alert("❌ Error al actualizar evento: " + error);
    }
  } catch (error) {
    console.error("Error updating event:", error);
    alert("❌ Error: " + error.message);
  }
}

function deleteEventModal() {
  if (
    confirm(
      "¿Estás seguro de que deseas eliminar este evento? Esta acción no se puede deshacer."
    )
  ) {
    deleteEvent(window.currentEventId);
  }
}

async function deleteEvent(eventId) {
  try {
    const response = await fetch(`${API_BASE}/events/${eventId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.ok) {
      alert("✅ Evento eliminado exitosamente");
      closeEventModal();
      loadDashboard();
    } else {
      alert("❌ Error al eliminar evento");
    }
  } catch (error) {
    console.error("Error deleting event:", error);
    alert("Error: " + error.message);
  }
}

// Cerrar modal al hacer clic fuera de él
window.addEventListener("click", (event) => {
  const modal = document.getElementById("event-modal");
  if (event.target === modal) {
    closeEventModal();
  }
});

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "/auth.html";
}

// Auto-cargar dashboard cada 30 segundos
setInterval(loadDashboard, 30000);
