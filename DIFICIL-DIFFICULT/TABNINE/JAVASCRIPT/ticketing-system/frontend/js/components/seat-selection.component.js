class SeatSelectionComponent {
  constructor() {
    this.container = document.getElementById("seatMap");
    this.summaryContainer = document.getElementById("selectedSeats");
    this.confirmBtn = document.getElementById("confirmSelectionBtn");
    this.timerElement = document.getElementById("holdTimer");
    this.timerText = document.getElementById("timerText");

    this.currentEvent = null;
    this.seats = [];
    this.selectedSeats = [];
    this.holdTimer = null;
    this.holdExpiry = null;
    this.holdId = null;
    this.queueToken = null;

    this.initializeEventListeners();
  }

  initializeEventListeners() {
    if (this.confirmBtn) {
      this.confirmBtn.addEventListener("click", () => this.confirmSelection());
    }
  }

  async loadSeats(eventId) {
    try {
      app.showLoading();

      this.currentEvent = await eventService.getEventById(eventId);

      // Check if event is high demand
      if (this.currentEvent.high_demand) {
        // Check if user has queue token
        const queueInfo = sessionStorage.getItem(`queue_${eventId}`);
        if (!queueInfo) {
          Toast.warning("Este evento requiere unirse a la cola primero");
          app.showQueue(eventId);
          return;
        }
        const parsed = JSON.parse(queueInfo);
        this.queueToken = parsed.queueId;
      }

      const seatsData = await eventService.getEventSeats(eventId);
      this.seats = seatsData;

      this.render();
      this.connectSSE(eventId);
    } catch (error) {
      Toast.error("Error al cargar los asientos");
      app.showEventDetail(eventId);
    } finally {
      app.hideLoading();
    }
  }

  render() {
    if (!this.currentEvent || !this.seats.length) return;

    // Group seats by section and row
    const seatsBySection = {};
    this.seats.forEach((seat) => {
      if (!seatsBySection[seat.section]) {
        seatsBySection[seat.section] = {};
      }
      if (!seatsBySection[seat.section][seat.row]) {
        seatsBySection[seat.section][seat.row] = [];
      }
      seatsBySection[seat.section][seat.row].push(seat);
    });

    // Render seat map
    let html = '<div class="stage">ESCENARIO</div>';

    Object.keys(seatsBySection).forEach((section) => {
      html += `<div class="seat-section">`;
      html += `<h4 class="seat-section-title">${section}</h4>`;

      Object.keys(seatsBySection[section])
        .sort()
        .forEach((row) => {
          const seats = seatsBySection[section][row].sort(
            (a, b) => a.number - b.number
          );
          html += `<div class="seat-row">`;
          html += `<span class="seat-row-label">${row}</span>`;

          seats.forEach((seat) => {
            const statusClass = this.getSeatStatusClass(seat);
            const isClickable = seat.status?.toUpperCase() === "AVAILABLE";
            html += `
                        <div class="seat ${statusClass}"
                             data-seat-id="${seat.id}"
                             ${isClickable ? 'style="cursor: pointer;"' : ""}>
                            ${seat.number}
                        </div>
                    `;
          });

          html += `</div>`;
        });

      html += `</div>`;
    });

    // Add legend
    html += `
            <div class="seat-legend">
                <div class="seat-legend-item">
                    <div class="seat-legend-icon available"></div>
                    <span>Disponible</span>
                </div>
                <div class="seat-legend-item">
                    <div class="seat-legend-icon selected"></div>
                    <span>Seleccionado</span>
                </div>
                <div class="seat-legend-item">
                    <div class="seat-legend-icon held"></div>
                    <span>Reservado</span>
                </div>
                <div class="seat-legend-item">
                    <div class="seat-legend-icon sold"></div>
                    <span>Vendido</span>
                </div>
            </div>
        `;

    this.container.innerHTML = html;

    // Add click listener with event delegation (one listener on container)
    this.container.addEventListener("click", (e) => {
      const seatEl = e.target.closest(".seat");
      if (seatEl) {
        const seatId = seatEl.dataset.seatId;
        console.log("Seat clicked:", seatId, "Status:", seatEl.className);
        if (
          seatEl.classList.contains("available") ||
          seatEl.classList.contains("selected")
        ) {
          this.toggleSeat(seatId);
        }
      }
    });

    this.updateSummary();
  }

  getSeatStatusClass(seat) {
    if (this.selectedSeats.includes(seat.id)) {
      return "selected";
    }
    return seat.status.toLowerCase();
  }

  toggleSeat(seatId) {
    console.log("toggleSeat called with:", seatId);
    const index = this.selectedSeats.indexOf(seatId);

    if (index > -1) {
      this.selectedSeats.splice(index, 1);
    } else {
      if (this.selectedSeats.length >= CONFIG.MAX_SEATS_PER_ORDER) {
        Toast.warning(
          `Máximo ${CONFIG.MAX_SEATS_PER_ORDER} asientos por orden`
        );
        return;
      }
      this.selectedSeats.push(seatId);
    }

    console.log("Selected seats:", this.selectedSeats);
    this.render();
    this.updateSummary();
  }

  async holdSeats() {
    try {
      const response = await eventService.holdSeats(
        this.currentEvent.id,
        this.selectedSeats,
        this.queueToken
      );

      this.holdId = response.holdId;
      this.holdExpiry = new Date(response.expiresAt);
      this.startTimer();
      Toast.success("Asientos reservados temporalmente");
    } catch (error) {
      console.error("Hold error:", error);
      this.selectedSeats = [];
      this.render();
      this.updateSummary();
      Toast.error(error.message || "Error al reservar asientos");
    }
  }

  startTimer() {
    this.timerElement.style.display = "flex";

    this.holdTimer = setInterval(() => {
      const now = new Date();
      const remaining = this.holdExpiry - now;

      if (remaining <= 0) {
        this.handleTimerExpired();
        return;
      }

      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);

      this.timerText.textContent = `${minutes}:${seconds
        .toString()
        .padStart(2, "0")}`;

      // Warning when time is running out
      if (remaining <= CONFIG.TIMER_WARNING_THRESHOLD) {
        this.timerElement.classList.add("warning");
      }
    }, 1000);
  }

  stopTimer() {
    if (this.holdTimer) {
      clearInterval(this.holdTimer);
      this.holdTimer = null;
    }
    this.timerElement.style.display = "none";
    this.timerElement.classList.remove("warning");
  }

  handleTimerExpired() {
    this.stopTimer();
    Toast.error("El tiempo de reserva ha expirado");
    this.selectedSeats = [];
    this.holdExpiry = null;
    this.loadSeats(this.currentEvent.id);
  }

  updateSummary() {
    if (this.selectedSeats.length === 0) {
      this.summaryContainer.innerHTML =
        '<p class="empty-selection">No has seleccionado ningún asiento</p>';
      this.confirmBtn.disabled = true;
      return;
    }

    const selectedSeatObjects = this.seats.filter((seat) =>
      this.selectedSeats.includes(seat.id)
    );

    const total = selectedSeatObjects.reduce(
      (sum, seat) => sum + seat.price,
      0
    );

    let html = '<div class="selected-seats-list">';
    selectedSeatObjects.forEach((seat) => {
      html += `
                <div class="selected-seat-item">
                    <div class="selected-seat-info">
                        <span class="selected-seat-label">${seat.section} - Fila ${seat.row}, Asiento ${seat.number}</span>
                        <span class="selected-seat-price">$${seat.price}</span>
                    </div>
                    <button class="btn-remove-seat" data-seat-id="${seat.id}">×</button>
                </div>
            `;
    });
    html += "</div>";
    html += `
            <div class="selection-total">
                <span>Total:</span>
                <span class="total-amount">$${total}</span>
            </div>
        `;

    this.summaryContainer.innerHTML = html;
    this.confirmBtn.disabled = false;

    // Add remove listeners
    this.summaryContainer
      .querySelectorAll(".btn-remove-seat")
      .forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const seatId = btn.dataset.seatId;
          this.toggleSeat(seatId);
        });
      });
  }

  connectSSE(eventId) {
    SSE.connect(eventId);

    SSE.on("seat-update", (data) => {
      const seat = this.seats.find((s) => s.id === data.seatId);
      if (seat) {
        seat.status = data.status;

        // If a selected seat was taken by someone else
        if (
          this.selectedSeats.includes(data.seatId) &&
          data.status !== "available"
        ) {
          this.selectedSeats = this.selectedSeats.filter(
            (id) => id !== data.seatId
          );
          Toast.warning("Un asiento seleccionado ya no está disponible");
        }

        this.render();
      }
    });
  }

  async confirmSelection() {
    if (this.selectedSeats.length === 0) {
      Toast.warning("Selecciona al menos un asiento");
      return;
    }

    try {
      app.showLoading();

      // First, hold the seats if not already held
      if (!this.holdExpiry) {
        await this.holdSeats();
      }

      // Then create the order with the hold ID
      const order = await orderService.createOrder(this.holdId);

      this.stopTimer();
      this.cleanup();

      Toast.success("Orden creada exitosamente");
      app.showOrderConfirmation(order.id);
    } catch (error) {
      console.error("Confirm selection error:", error);
      Toast.error(error.message || "Error al procesar la orden");
    } finally {
      app.hideLoading();
    }
  }

  cleanup() {
    this.stopTimer();
    SSE.disconnect();
    this.selectedSeats = [];
    this.holdExpiry = null;
    this.holdId = null;
    this.seats = [];
    this.currentEvent = null;
  }
}
