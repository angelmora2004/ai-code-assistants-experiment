class EventsComponent {
  constructor() {
    this.eventsList = document.getElementById("eventsList");
    this.loadingSpinner = document.getElementById("loadingSpinner");
  }

  async loadEvents() {
    try {
      this.showSpinner();
      const events = await eventService.getEvents();
      this.renderEvents(events);
    } catch (error) {
      console.error("Error loading events:", error);
      Toast.error("Error al cargar eventos");
    } finally {
      this.hideSpinner();
    }
  }

  renderEvents(events) {
    if (!this.eventsList) return;

    this.eventsList.innerHTML = "";

    if (events.length === 0) {
      this.eventsList.innerHTML = "<p>No hay eventos disponibles</p>";
      return;
    }

    events.forEach((event) => {
      const eventEl = document.createElement("div");
      eventEl.className = "event-card";

      const startDate = new Date(event.start_at);
      const formattedDate = startDate.toLocaleDateString("es-ES", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const availableSeats = event.available_seats || 0;
      const totalSeats = event.total_seats || 1;
      const seatPercentage = Math.round((availableSeats / totalSeats) * 100);

      eventEl.innerHTML = `
                <div class="event-card-header">
                    <h3>${event.name}</h3>
                    ${
                      event.high_demand
                        ? '<span class="badge badge-hot">¡Demanda Alta!</span>'
                        : ""
                    }
                </div>
                <div class="event-card-body">
                    <p class="event-date">📅 ${formattedDate}</p>
                    <p class="event-status">Estado: <strong>${
                      event.status
                    }</strong></p>
                    <div class="event-info-grid">
                        <div class="event-info-item">
                            <strong>Asientos</strong>
                            <span>${availableSeats} disponibles</span>
                        </div>
                        <div class="event-info-item">
                            <strong>Disponibilidad</strong>
                            <span>${seatPercentage}%</span>
                        </div>
                    </div>
                </div>
                <div class="event-card-footer">
                    <button class="btn btn-primary" onclick="app.showEventDetail('${
                      event.id
                    }')">
                        Ver Detalles
                    </button>
                </div>
            `;

      this.eventsList.appendChild(eventEl);
    });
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
