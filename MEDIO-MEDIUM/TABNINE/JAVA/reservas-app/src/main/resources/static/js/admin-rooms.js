document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("jwtToken");

  // 1. Verificar si el usuario está autenticado como admin
  if (!token) {
    window.location.href = "/login.html";
    return;
  }

  // Intentamos cargar las salas. Si falla por autorización, redirigimos.
  loadRooms(token);

  // 2. Manejar el envío del formulario para crear o actualizar salas
  const roomForm = document.getElementById("room-form");
  roomForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await handleFormSubmit(token);
  });

  // 3. Botón para cancelar la edición
  const cancelBtn = document.getElementById("btn-cancel");
  cancelBtn.addEventListener("click", () => {
    resetForm();
  });
});

// Carga y muestra todas las salas
async function loadRooms(token) {
  const container = document.getElementById("rooms-list-container");
  try {
    const response = await fetch("/api/rooms", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.status === 403) {
      // Prohibido (no es admin)
      window.location.href = "/"; // Redirigir a la página principal
      return;
    }
    if (!response.ok) {
      throw new Error("Error al cargar las salas.");
    }

    const rooms = await response.json();
    container.innerHTML = ""; // Limpiar mensaje de "cargando"

    if (rooms.length === 0) {
      container.innerHTML = "<p>No hay salas creadas todavía.</p>";
      return;
    }

    const ul = document.createElement("ul");
    ul.className = "admin-rooms-list";

    rooms.forEach((room) => {
      const li = document.createElement("li");
      li.className = "admin-room-item";
      li.innerHTML = `
                <div class="room-info">
                    <h3>${room.name}</h3>
                    <p><strong>👥 Capacidad:</strong> ${
                      room.capacity
                    } personas</p>
                    <p><strong>🛠️ Recursos:</strong> ${
                      room.resources.length > 0
                        ? room.resources.join(", ")
                        : "Ninguno"
                    }</p>
                </div>
                <div class="room-actions">
                    <button class="btn-edit" data-id="${
                      room.id
                    }">✏️ Editar</button>
                    <button class="btn-delete" data-id="${
                      room.id
                    }">🗑️ Eliminar</button>
                </div>
            `;
      ul.appendChild(li);
    });

    container.appendChild(ul);

    // Añadir listeners a los botones de editar y eliminar
    document.querySelectorAll(".btn-edit").forEach((button) => {
      button.addEventListener("click", () =>
        populateFormForEdit(button.dataset.id, token)
      );
    });
    document.querySelectorAll(".btn-delete").forEach((button) => {
      button.addEventListener("click", () =>
        deleteRoom(button.dataset.id, token)
      );
    });
  } catch (error) {
    container.innerHTML = `<p class="error-message">${error.message}</p>`;
  }
}

// Función para resetear el formulario
function resetForm() {
  const form = document.getElementById("room-form");
  form.reset();
  document.getElementById("roomId").value = "";
  document.getElementById("form-title").innerText = "➕ Añadir Nueva Sala";
  document.getElementById("form-message").innerHTML = "";
  document.getElementById("btn-cancel").style.display = "none";
}

// Maneja la creación o actualización de una sala
async function handleFormSubmit(token) {
  const form = document.getElementById("room-form");
  const messageDiv = document.getElementById("form-message");
  const roomId = document.getElementById("roomId").value;
  const name = document.getElementById("name").value;
  const capacity = document.getElementById("capacity").value;
  const resources = document
    .getElementById("resources")
    .value.split(",")
    .map((r) => r.trim())
    .filter((r) => r);

  const method = roomId ? "PUT" : "POST";
  const url = roomId ? `/api/rooms/${roomId}` : "/api/rooms";

  try {
    const response = await fetch(url, {
      method: method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, capacity, resources }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "No se pudo guardar la sala.");
    }

    messageDiv.innerHTML = `<p class="success-message">Sala guardada con éxito.</p>`;
    form.reset();
    document.getElementById("roomId").value = ""; // Asegurarse de limpiar el ID
    document.getElementById("form-title").innerText = "➕ Añadir Nueva Sala";
    document.getElementById("btn-cancel").style.display = "none";

    await loadRooms(token); // Recargar la lista de salas
  } catch (error) {
    messageDiv.innerHTML = `<p class="error-message">${error.message}</p>`;
  }
}

// Rellena el formulario con los datos de una sala para editarla
async function populateFormForEdit(roomId, token) {
  try {
    const response = await fetch(`/api/rooms/${roomId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok)
      throw new Error("No se pudo obtener los datos de la sala.");

    const room = await response.json();
    document.getElementById("roomId").value = room.id;
    document.getElementById("name").value = room.name;
    document.getElementById("capacity").value = room.capacity;
    document.getElementById("resources").value = room.resources.join(", ");
    document.getElementById("form-title").innerText = "✏️ Editar Sala";
    document.getElementById("btn-cancel").style.display = "inline-block";
    window.scrollTo(0, 0); // Subir al inicio de la página para ver el formulario
  } catch (error) {
    alert(error.message);
  }
}

// Elimina una sala
async function deleteRoom(roomId, token) {
  if (!confirm("¿Estás seguro de que quieres eliminar esta sala?")) {
    return;
  }

  try {
    const response = await fetch(`/api/rooms/${roomId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "No se pudo eliminar la sala.");
    }

    await loadRooms(token); // Recargar la lista
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
}
