class AdminComponent {
  constructor() {
    this.adminContainer = document.getElementById("adminContainer");
    this.eventsList = document.getElementById("adminEventsList");
    this.loadingSpinner = document.getElementById("loadingSpinner");
    this.currentEditingEventId = null;
    this.venues = [];

    this.initializeEventListeners();
    this.loadVenues();
  }

  async loadVenues() {
    try {
      this.venues = await venueService.getVenues();
      this.populateVenueDropdown();
    } catch (error) {
      console.error("Error loading venues:", error);
      Toast.error("Error al cargar sedes");
    }
  }

  populateVenueDropdown() {
    const venueSelect = document.getElementById("eventVenueId");
    if (!venueSelect) return;

    venueSelect.innerHTML = '<option value="">Selecciona una sede</option>';
    this.venues.forEach((venue) => {
      const option = document.createElement("option");
      option.value = venue.id;
      option.textContent = venue.name;
      venueSelect.appendChild(option);
    });
  }

  initializeEventListeners() {
    // New event button
    const newEventBtn = document.getElementById("newEventBtn");
    if (newEventBtn) {
      newEventBtn.addEventListener("click", () => this.showEventForm());
    }

    // Create event form submission
    const eventForm = document.getElementById("eventForm");
    if (eventForm) {
      eventForm.addEventListener("submit", (e) => this.handleEventSubmit(e));
    }

    // Cancel form button
    const cancelFormBtn = document.getElementById("cancelFormBtn");
    if (cancelFormBtn) {
      cancelFormBtn.addEventListener("click", () => this.hideEventForm());
    }
  }

  async loadEvents() {
    try {
      this.showSpinner();
      const events = await eventService.getEvents();
      this.renderEventsList(events);
    } catch (error) {
      console.error("Error loading events:", error);
      Toast.error("Error al cargar eventos");
    } finally {
      this.hideSpinner();
    }
  }

  renderEventsList(events) {
    if (!this.eventsList) return;

    this.eventsList.innerHTML = "";

    if (events.length === 0) {
      this.eventsList.innerHTML = "<p>No hay eventos</p>";
      return;
    }

    const table = document.createElement("table");
    table.className = "admin-table";
    table.innerHTML = `
      <thead>
        <tr>
          <th>Evento</th>
          <th>Fecha</th>
          <th>Estado</th>
          <th>Asientos</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        ${events
          .map(
            (event) => `
          <tr>
            <td>${event.name}</td>
            <td>${new Date(event.start_at).toLocaleDateString("es-ES")}</td>
            <td><span class="badge badge-primary">${event.status}</span></td>
            <td>${event.available_seats}/${event.total_seats}</td>
            <td>
              <button class="btn btn-sm btn-primary" onclick="adminComponent.editEvent('${
                event.id
              }')">
                Editar
              </button>
              <button class="btn btn-sm btn-danger" onclick="adminComponent.deleteEvent('${
                event.id
              }')">
                Eliminar
              </button>
            </td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    `;
    this.eventsList.appendChild(table);
  }

  showEventForm(eventId = null) {
    const formContainer = document.getElementById("eventFormContainer");
    if (!formContainer) return;

    if (eventId) {
      this.currentEditingEventId = eventId;
      // Load event data for editing
      this.loadEventForEdit(eventId);
    } else {
      this.currentEditingEventId = null;
      this.clearEventForm();
    }

    formContainer.style.display = "block";
  }

  hideEventForm() {
    const formContainer = document.getElementById("eventFormContainer");
    if (formContainer) {
      formContainer.style.display = "none";
    }
    this.clearEventForm();
  }

  clearEventForm() {
    const form = document.getElementById("eventForm");
    if (form) {
      form.reset();
    }
    this.currentEditingEventId = null;
  }

  async loadEventForEdit(eventId) {
    try {
      const event = await eventService.getEventById(eventId);
      this.populateEventForm(event);
    } catch (error) {
      Toast.error("Error al cargar evento");
    }
  }

  populateEventForm(event) {
    document.getElementById("eventName").value = event.name || "";
    document.getElementById("eventStartAt").value = new Date(event.start_at)
      .toISOString()
      .slice(0, 16);
    document.getElementById("eventVenueId").value = event.venue_id || "";
    document.getElementById("eventTotalSeats").value = event.total_seats || "";
    document.getElementById("eventHighDemand").checked =
      event.high_demand || false;
  }

  async handleEventSubmit(e) {
    e.preventDefault();

    const name = document.getElementById("eventName").value;
    const startAt = document.getElementById("eventStartAt").value;
    const venueId = document.getElementById("eventVenueId").value;
    const totalSeats = parseInt(
      document.getElementById("eventTotalSeats").value
    );
    const highDemand = document.getElementById("eventHighDemand").checked;

    if (!name || !startAt || !venueId || !totalSeats) {
      Toast.error("Por favor completa todos los campos");
      return;
    }

    try {
      this.showSpinner();

      if (this.currentEditingEventId) {
        // Update event
        await eventService.updateEvent(this.currentEditingEventId, {
          name,
          startAt,
          highDemand,
        });
        Toast.success("Evento actualizado exitosamente");
      } else {
        // Create new event
        const priceTiers = {
          VIP: 150,
          GENERAL: 100,
          BALCONY: 75,
        };

        const newEvent = {
          venueId,
          name,
          startAt,
          highDemand,
          priceTiers,
          totalSeats,
        };

        await eventService.createEvent(newEvent);
        Toast.success("Evento creado exitosamente");
      }

      this.hideEventForm();
      this.loadEvents();
    } catch (error) {
      console.error("Error:", error);
      Toast.error(
        this.currentEditingEventId
          ? "Error al actualizar evento"
          : "Error al crear evento"
      );
    } finally {
      this.hideSpinner();
    }
  }

  async editEvent(eventId) {
    this.showEventForm(eventId);
  }

  async deleteEvent(eventId) {
    if (confirm("¿Estás seguro de que deseas eliminar este evento?")) {
      try {
        this.showSpinner();
        await eventService.deleteEvent(eventId);
        Toast.success("Evento eliminado exitosamente");
        this.loadEvents();
      } catch (error) {
        console.error("Error deleting event:", error);
        Toast.error("Error al eliminar evento");
      } finally {
        this.hideSpinner();
      }
    }
  }

  showSpinner() {
    if (this.loadingSpinner) {
      this.loadingSpinner.style.display = "flex";
    }
  }

  hideSpinner() {
    if (this.loadingSpinner) {
      this.loadingSpinner.style.display = "none";
    }
  }
}
