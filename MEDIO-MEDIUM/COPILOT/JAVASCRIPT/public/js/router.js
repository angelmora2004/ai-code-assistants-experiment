// Simple Router
const Router = {
  routes: {},
  currentPage: 1,

  init() {
    window.addEventListener("popstate", () => this.loadRoute());

    // Handle navigation clicks
    document.addEventListener("click", (e) => {
      if (e.target.matches("[data-link]") || e.target.closest("[data-link]")) {
        e.preventDefault();
        const link = e.target.matches("[data-link]")
          ? e.target
          : e.target.closest("[data-link]");
        this.navigate(link.getAttribute("href"));
      }
    });

    this.loadRoute();
  },

  register(path, handler) {
    this.routes[path] = handler;
  },

  navigate(path) {
    window.history.pushState({}, "", path);
    this.loadRoute();
  },

  async loadRoute() {
    if (!Auth.isAuthenticated) return;

    const path = window.location.pathname;
    const mainContent = document.getElementById("mainContent");

    // Highlight active nav link
    document.querySelectorAll(".nav-link").forEach((link) => {
      link.style.fontWeight =
        link.getAttribute("href") === path ? "bold" : "normal";
    });

    // Match route
    if (path === "/" || path === "/rooms") {
      await this.showRoomsList();
    } else if (path.match(/^\/rooms\/\d+$/)) {
      const roomId = path.split("/")[2];
      await this.showRoomDetail(roomId);
    } else if (path === "/my-reservations") {
      await this.showMyReservations();
    } else if (path === "/admin/rooms") {
      if (!Auth.isAdmin()) {
        this.navigate("/");
        return;
      }
      await this.showAdminRooms();
    } else {
      mainContent.innerHTML =
        '<div class="card"><h2>404 - Página no encontrada</h2></div>';
    }
  },

  async showRoomsList() {
    const mainContent = document.getElementById("mainContent");
    mainContent.innerHTML = `
      <div class="card">
        <h2>Salas Disponibles</h2>
        <div class="filters">
          <div class="filters-grid">
            <div class="form-group">
              <label>Buscar por nombre</label>
              <input type="text" id="searchFilter" placeholder="Nombre de sala...">
            </div>
            <div class="form-group">
              <label>Capacidad mínima</label>
              <input type="number" id="capacityFilter" placeholder="Ej: 10">
            </div>
            <div class="form-group">
              <label>Recurso</label>
              <input type="text" id="resourceFilter" placeholder="Ej: Proyector">
            </div>
          </div>
          <button id="applyFilters" class="btn btn-primary">Aplicar Filtros</button>
          <button id="clearFilters" class="btn btn-secondary">Limpiar</button>
        </div>
      </div>
      <div id="roomsContainer" class="loading">Cargando salas...</div>
      <div id="paginationContainer"></div>
    `;

    const loadRooms = async (page = 1) => {
      try {
        const params = { page, size: 9 };
        const search = document.getElementById("searchFilter").value;
        const minCapacity = document.getElementById("capacityFilter").value;
        const resource = document.getElementById("resourceFilter").value;

        if (search) params.search = search;
        if (minCapacity) params.minCapacity = minCapacity;
        if (resource) params.resource = resource;

        const data = await API.getRooms(params);

        if (data.data.length === 0) {
          document.getElementById("roomsContainer").innerHTML =
            "<p>No se encontraron salas.</p>";
          document.getElementById("paginationContainer").innerHTML = "";
          return;
        }

        document.getElementById("roomsContainer").innerHTML = `
          <div class="rooms-grid">
            ${data.data
              .map(
                (room) => `
              <div class="room-card" onclick="Router.navigate('/rooms/${
                room.id
              }')">
                <h3>${room.name}</h3>
                <p class="room-capacity">👥 Capacidad: ${
                  room.capacity
                } personas</p>
                <div class="room-resources">
                  ${room.resources
                    .map((r) => `<span class="resource-tag">${r}</span>`)
                    .join("")}
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        `;

        // Pagination
        if (data.pagination.totalPages > 1) {
          document.getElementById("paginationContainer").innerHTML = `
            <div class="pagination">
              <button class="btn btn-secondary" ${page === 1 ? "disabled" : ""} 
                      onclick="loadRoomsPage(${page - 1})">Anterior</button>
              <span>Página ${page} de ${data.pagination.totalPages}</span>
              <button class="btn btn-secondary" ${
                page === data.pagination.totalPages ? "disabled" : ""
              } 
                      onclick="loadRoomsPage(${page + 1})">Siguiente</button>
            </div>
          `;
        }
      } catch (error) {
        document.getElementById("roomsContainer").innerHTML = `
          <div class="error-message show">${error.message}</div>
        `;
      }
    };

    window.loadRoomsPage = loadRooms;

    document
      .getElementById("applyFilters")
      .addEventListener("click", () => loadRooms(1));
    document.getElementById("clearFilters").addEventListener("click", () => {
      document.getElementById("searchFilter").value = "";
      document.getElementById("capacityFilter").value = "";
      document.getElementById("resourceFilter").value = "";
      loadRooms(1);
    });

    await loadRooms(1);
  },

  async showRoomDetail(roomId) {
    const mainContent = document.getElementById("mainContent");
    mainContent.innerHTML =
      '<div class="loading">Cargando detalles de la sala...</div>';

    try {
      const room = await API.getRoom(roomId);

      const today = new Date().toISOString().split("T")[0];

      mainContent.innerHTML = `
        <div class="card">
          <button onclick="Router.navigate('/')" class="btn btn-secondary">← Volver a Salas</button>
          <h2>${room.name}</h2>
          <p><strong>Capacidad:</strong> ${room.capacity} personas</p>
          <p><strong>Recursos:</strong></p>
          <div class="room-resources">
            ${room.resources
              .map((r) => `<span class="resource-tag">${r}</span>`)
              .join("")}
          </div>
        </div>

        <div class="card">
          <h3>Ver Disponibilidad</h3>
          <div class="form-group">
            <label>Seleccionar fecha</label>
            <input type="date" id="availabilityDate" value="${today}" min="${today}">
          </div>
          <button id="checkAvailability" class="btn btn-primary">Ver Disponibilidad</button>
          <div id="availabilityResult"></div>
        </div>

        <div class="card">
          <h3>Crear Reserva</h3>
          <form id="createReservationForm">
            <div class="form-row">
              <div class="form-group">
                <label>Fecha y Hora de Inicio (UTC)</label>
                <input type="datetime-local" id="startTime" required>
              </div>
              <div class="form-group">
                <label>Fecha y Hora de Fin (UTC)</label>
                <input type="datetime-local" id="endTime" required>
              </div>
            </div>
            <div id="reservationError" class="error-message"></div>
            <div id="reservationSuccess" class="success-message" style="display: none;"></div>
            <button type="submit" class="btn btn-success">Crear Reserva</button>
          </form>
          <p class="auth-hint">Horario permitido: 08:00 - 20:00 UTC. Máximo 2 reservas activas y 3 horas por día.</p>
        </div>
      `;

      // Check availability
      document
        .getElementById("checkAvailability")
        .addEventListener("click", async () => {
          const date = document.getElementById("availabilityDate").value;
          const resultDiv = document.getElementById("availabilityResult");
          resultDiv.innerHTML =
            '<div class="loading">Cargando disponibilidad...</div>';

          try {
            const data = await API.getRoomAvailability(roomId, date);

            resultDiv.innerHTML = `
            <div class="availability-timeline">
              <h4>Disponibilidad para ${date}</h4>
              <p><strong>Horario de trabajo:</strong> ${
                data.workingHours.start
              } - ${data.workingHours.end}</p>
              
              ${
                data.occupied.length === 0
                  ? '<div class="info-message">No hay reservas para esta fecha. Toda la jornada está disponible.</div>'
                  : `<div>
                  <p><strong>Reservas ocupadas:</strong></p>
                  <ul>
                    ${data.occupied
                      .map(
                        (slot) => `
                      <li>${new Date(slot.start).toLocaleTimeString("es", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })} - 
                          ${new Date(slot.end).toLocaleTimeString("es", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          <span class="status status-${slot.status.toLowerCase()}">${
                          slot.status
                        }</span>
                      </li>
                    `
                      )
                      .join("")}
                  </ul>
                </div>`
              }
              
              ${
                data.available.length > 0
                  ? `<div>
                  <p><strong>Espacios disponibles:</strong></p>
                  <ul>
                    ${data.available
                      .map(
                        (slot) => `
                      <li>${new Date(slot.start).toLocaleTimeString("es", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })} - 
                          ${new Date(slot.end).toLocaleTimeString("es", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}</li>
                    `
                      )
                      .join("")}
                  </ul>
                </div>`
                  : '<div class="error-message show">No hay espacios disponibles para esta fecha.</div>'
              }
            </div>
          `;
          } catch (error) {
            resultDiv.innerHTML = `<div class="error-message show">${error.message}</div>`;
          }
        });

      // Create reservation
      document
        .getElementById("createReservationForm")
        .addEventListener("submit", async (e) => {
          e.preventDefault();
          const startTime = document.getElementById("startTime").value;
          const endTime = document.getElementById("endTime").value;
          const errorDiv = document.getElementById("reservationError");
          const successDiv = document.getElementById("reservationSuccess");

          errorDiv.classList.remove("show");
          successDiv.style.display = "none";

          try {
            const start = new Date(startTime).toISOString();
            const end = new Date(endTime).toISOString();

            await API.createReservation({
              roomId: parseInt(roomId),
              start,
              end,
            });

            successDiv.textContent = "✓ Reserva creada exitosamente";
            successDiv.style.display = "block";
            document.getElementById("createReservationForm").reset();

            // Refresh availability
            document.getElementById("checkAvailability").click();
          } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.classList.add("show");
          }
        });
    } catch (error) {
      mainContent.innerHTML = `<div class="card"><div class="error-message show">${error.message}</div></div>`;
    }
  },

  async showMyReservations() {
    const mainContent = document.getElementById("mainContent");
    mainContent.innerHTML = `
      <div class="card">
        <h2>Mis Reservas</h2>
      </div>
      <div id="reservationsContainer" class="loading">Cargando reservas...</div>
      <div id="paginationContainer"></div>
    `;

    const loadReservations = async (page = 1) => {
      try {
        const data = await API.getMyReservations({ page, size: 10 });

        if (data.data.length === 0) {
          document.getElementById("reservationsContainer").innerHTML =
            '<div class="card"><p>No tienes reservas.</p></div>';
          return;
        }

        document.getElementById("reservationsContainer").innerHTML = `
          <div class="card">
            <div class="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Sala</th>
                    <th>Inicio</th>
                    <th>Fin</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.data
                    .map(
                      (res) => `
                    <tr>
                      <td>${res.room_name}</td>
                      <td>${new Date(res.start_time).toLocaleString("es")}</td>
                      <td>${new Date(res.end_time).toLocaleString("es")}</td>
                      <td><span class="status status-${res.status.toLowerCase()}">${
                        res.status
                      }</span></td>
                      <td>
                        ${
                          res.status !== "CANCELLED"
                            ? `<button class="btn btn-danger btn-sm" onclick="cancelReservation(${res.id})">Cancelar</button>`
                            : "-"
                        }
                      </td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;

        if (data.pagination.totalPages > 1) {
          document.getElementById("paginationContainer").innerHTML = `
            <div class="pagination">
              <button class="btn btn-secondary" ${page === 1 ? "disabled" : ""} 
                      onclick="loadMyReservationsPage(${
                        page - 1
                      })">Anterior</button>
              <span>Página ${page} de ${data.pagination.totalPages}</span>
              <button class="btn btn-secondary" ${
                page === data.pagination.totalPages ? "disabled" : ""
              } 
                      onclick="loadMyReservationsPage(${
                        page + 1
                      })">Siguiente</button>
            </div>
          `;
        }
      } catch (error) {
        document.getElementById("reservationsContainer").innerHTML = `
          <div class="card"><div class="error-message show">${error.message}</div></div>
        `;
      }
    };

    window.loadMyReservationsPage = loadReservations;
    window.cancelReservation = async (id) => {
      if (!confirm("¿Estás seguro de que deseas cancelar esta reserva?"))
        return;

      try {
        await API.cancelReservation(id);
        await loadReservations(1);
      } catch (error) {
        alert("Error al cancelar: " + error.message);
      }
    };

    await loadReservations(1);
  },

  async showAdminRooms() {
    const mainContent = document.getElementById("mainContent");
    mainContent.innerHTML = `
      <div class="card">
        <h2>Administración de Salas</h2>
        <button id="showCreateForm" class="btn btn-primary">+ Nueva Sala</button>
        
        <div id="createFormContainer" style="display: none; margin-top: 1.5rem;">
          <h3 id="formTitle">Crear Nueva Sala</h3>
          <form id="roomForm">
            <input type="hidden" id="editRoomId">
            <div class="form-group">
              <label>Nombre</label>
              <input type="text" id="roomName" required>
            </div>
            <div class="form-group">
              <label>Capacidad</label>
              <input type="number" id="roomCapacity" min="1" required>
            </div>
            <div class="form-group">
              <label>Recursos (separados por coma)</label>
              <input type="text" id="roomResources" placeholder="Proyector, WiFi, Pizarra">
            </div>
            <div id="formError" class="error-message"></div>
            <div class="action-buttons">
              <button type="submit" class="btn btn-success" id="saveRoomBtn">Guardar</button>
              <button type="button" class="btn btn-secondary" id="cancelFormBtn">Cancelar</button>
            </div>
          </form>
        </div>
      </div>
      <div id="roomsListContainer" class="loading">Cargando salas...</div>
    `;

    const loadRooms = async () => {
      try {
        const data = await API.getRooms({ size: 100 });

        document.getElementById("roomsListContainer").innerHTML = `
          <div class="card">
            <div class="table-container">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Capacidad</th>
                    <th>Recursos</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.data
                    .map(
                      (room) => `
                    <tr>
                      <td>${room.id}</td>
                      <td>${room.name}</td>
                      <td>${room.capacity}</td>
                      <td>${room.resources.join(", ")}</td>
                      <td class="action-buttons">
                        <button class="btn btn-primary btn-sm" onclick="editRoom(${
                          room.id
                        })">Editar</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteRoom(${
                          room.id
                        })">Eliminar</button>
                      </td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } catch (error) {
        document.getElementById("roomsListContainer").innerHTML = `
          <div class="card"><div class="error-message show">${error.message}</div></div>
        `;
      }
    };

    document.getElementById("showCreateForm").addEventListener("click", () => {
      document.getElementById("createFormContainer").style.display = "block";
      document.getElementById("formTitle").textContent = "Crear Nueva Sala";
      document.getElementById("roomForm").reset();
      document.getElementById("editRoomId").value = "";
    });

    document.getElementById("cancelFormBtn").addEventListener("click", () => {
      document.getElementById("createFormContainer").style.display = "none";
      document.getElementById("roomForm").reset();
    });

    document
      .getElementById("roomForm")
      .addEventListener("submit", async (e) => {
        e.preventDefault();
        const errorDiv = document.getElementById("formError");
        errorDiv.classList.remove("show");

        const name = document.getElementById("roomName").value;
        const capacity = parseInt(
          document.getElementById("roomCapacity").value
        );
        const resourcesText = document.getElementById("roomResources").value;
        const resources = resourcesText
          ? resourcesText.split(",").map((r) => r.trim())
          : [];
        const editId = document.getElementById("editRoomId").value;

        try {
          if (editId) {
            await API.updateRoom(editId, { name, capacity, resources });
          } else {
            await API.createRoom({ name, capacity, resources });
          }

          document.getElementById("createFormContainer").style.display = "none";
          document.getElementById("roomForm").reset();
          await loadRooms();
        } catch (error) {
          errorDiv.textContent = error.message;
          errorDiv.classList.add("show");
        }
      });

    window.editRoom = async (id) => {
      try {
        const room = await API.getRoom(id);
        document.getElementById("createFormContainer").style.display = "block";
        document.getElementById("formTitle").textContent = "Editar Sala";
        document.getElementById("editRoomId").value = room.id;
        document.getElementById("roomName").value = room.name;
        document.getElementById("roomCapacity").value = room.capacity;
        document.getElementById("roomResources").value =
          room.resources.join(", ");
      } catch (error) {
        alert("Error al cargar sala: " + error.message);
      }
    };

    window.deleteRoom = async (id) => {
      if (!confirm("¿Estás seguro de que deseas eliminar esta sala?")) return;

      try {
        await API.deleteRoom(id);
        await loadRooms();
      } catch (error) {
        alert("Error al eliminar: " + error.message);
      }
    };

    await loadRooms();
  },
};
