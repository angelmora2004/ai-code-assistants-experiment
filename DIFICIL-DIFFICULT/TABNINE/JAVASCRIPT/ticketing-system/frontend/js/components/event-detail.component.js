class EventDetailComponent {
  constructor() {
    this.eventDetailContainer = document.getElementById("eventDetail");
    this.loadingSpinner = document.getElementById("loadingSpinner");
    this.currentEventId = null;
  }

  async loadEvent(eventId) {
    try {
      this.showSpinner();
      this.currentEventId = eventId;
      const event = await eventService.getEventById(eventId);
      const seats = await eventService.getEventSeats(eventId);

      this.renderEventDetail(event, seats);
    } catch (error) {
      console.error("Error loading event details:", error);
      Toast.error("Error al cargar detalles del evento");
    } finally {
      this.hideSpinner();
    }
  }

  renderEventDetail(event, seats) {
    if (!this.eventDetailContainer) return;

    const startDate = new Date(event.start_at);
    const formattedDate = startDate.toLocaleDateString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    this.eventDetailContainer.innerHTML = `
      <div class="event-detail-wrapper">
        <div class="event-detail-header">
          <h2>${event.name}</h2>
          ${
            event.high_demand
              ? '<span class="badge badge-hot">¡Demanda Alta!</span>'
              : ""
          }
        </div>
        
        <div class="event-detail-info">
          <div class="info-grid">
            <div class="info-card">
              <h4>📅 Fecha y Hora</h4>
              <p>${formattedDate}</p>
            </div>
            <div class="info-card">
              <h4>🏛️ Venue</h4>
              <p>${event.venue_name || "N/A"}</p>
            </div>
            <div class="info-card">
              <h4>📊 Estado</h4>
              <p><span class="badge badge-primary">${event.status}</span></p>
            </div>
          </div>
        </div>

        <div class="event-detail-action">
          <button class="btn btn-primary btn-lg" onclick="app.showSeatSelection('${
            event.id
          }')">
            Seleccionar Asientos
          </button>
        </div>
      </div>
    `;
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
