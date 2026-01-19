document.addEventListener("DOMContentLoaded", () => {
  const eventNameEl = document.getElementById("event-name");
  const eventDetailsEl = document.getElementById("event-details");
  const seatMapEl = document.getElementById("seat-map");
  const selectedSeatsListEl = document.getElementById("selected-seats-list");
  const totalPriceEl = document.getElementById("total-price");
  const reserveButton = document.getElementById("reserve-button");
  const errorMessageEl = document.getElementById("error-message");

  let selectedSeats = new Map(); // Usaremos un Map para guardar {id: price}
  let eventData = null;

  // 1. OBTENER ID DEL EVENTO Y CARGAR DATOS
  const params = new URLSearchParams(window.location.search);
  const eventId = params.get("id");

  if (!eventId) {
    showError("No se ha especificado un ID de evento.");
    return;
  }

  fetch(`/api/events/${eventId}`)
    .then((response) => {
      if (!response.ok) {
        throw new Error("El evento no fue encontrado.");
      }
      return response.json();
    })
    .then((data) => {
      eventData = data;
      renderEventDetails();
      renderSeatMap();
    })
    .catch((error) => {
      console.error("Error fetching event details:", error);
      showError(
        error.message || "No se pudo cargar la información del evento."
      );
    });

  // 2. FUNCIONES DE RENDERIZADO
  function renderEventDetails() {
    const formatDate = (dateString) => {
      const options = {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      };
      return new Date(dateString).toLocaleDateString("es-ES", options);
    };

    eventNameEl.textContent = eventData.name;
    eventDetailsEl.innerHTML = `
            <strong>Lugar:</strong> ${
              eventData.location
            } | <strong>Fecha:</strong> ${formatDate(eventData.date)}
        `;
  }

  function renderSeatMap() {
    seatMapEl.innerHTML = ""; // Limpiar el contenedor (y el spinner)
    eventData.seats.forEach((seat) => {
      const seatEl = document.createElement("div");
      seatEl.className = "seat";
      seatEl.textContent = seat.seatNumber;
      seatEl.dataset.seatId = seat.id; // UUID del asiento
      seatEl.dataset.price = seat.price;

      if (seat.status === "UNAVAILABLE") {
        seatEl.classList.add("unavailable");
      } else {
        seatEl.classList.add("available");
        if (selectedSeats.has(seat.id)) {
          seatEl.classList.add("selected");
        }
        seatEl.addEventListener("click", () =>
          toggleSeatSelection(seat, seatEl)
        );
      }
      seatMapEl.appendChild(seatEl);
    });
  }

  // 3. LÓGICA DE SELECCIÓN DE ASIENTOS
  function toggleSeatSelection(seat, seatEl) {
    const seatId = seat.id;
    if (selectedSeats.has(seatId)) {
      selectedSeats.delete(seatId);
      seatEl.classList.remove("selected");
    } else {
      selectedSeats.set(seatId, { number: seat.seatNumber, price: seat.price });
      seatEl.classList.add("selected");
    }
    updateOrderSummary();
  }

  function updateOrderSummary() {
    selectedSeatsListEl.innerHTML = "";
    let total = 0;

    if (selectedSeats.size === 0) {
      const li = document.createElement("li");
      li.textContent = "Ningún asiento seleccionado";
      selectedSeatsListEl.appendChild(li);
    } else {
      selectedSeats.forEach((seatInfo, seatId) => {
        const li = document.createElement("li");
        li.textContent = `Asiento ${
          seatInfo.number
        } - €${seatInfo.price.toFixed(2)}`;
        selectedSeatsListEl.appendChild(li);
        total += seatInfo.price;
      });
    }

    totalPriceEl.textContent = `€${total.toFixed(2)}`;
    reserveButton.disabled = selectedSeats.size === 0;
  }

  // 4. LÓGICA DE RESERVA CON PAGO AUTOMÁTICO
  reserveButton.addEventListener("click", async () => {
    // Verificar autenticación
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/auth.html";
      return;
    }

    reserveButton.disabled = true;
    reserveButton.textContent = "Procesando reserva...";
    errorMessageEl.textContent = "";

    const seatIds = Array.from(selectedSeats.keys());

    try {
      // Paso 1: Crear la orden
      console.log("Creando orden con asientos:", seatIds);
      const orderResponse = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventId: eventId,
          seatIds: seatIds,
        }),
      });

      if (!orderResponse.ok) {
        const errorText = await orderResponse.text();
        console.error("Error response:", errorText);
        try {
          const err = JSON.parse(errorText);
          throw new Error(err.message || "Error al crear la orden.");
        } catch (e) {
          throw new Error("Error al crear la orden: " + errorText);
        }
      }

      const order = await orderResponse.json();
      console.log("Orden creada:", order);

      // Paso 2: Procesar pago automático
      console.log("Procesando pago automático para orden:", order.id);
      const paymentResponse = await fetch(`/api/orders/${order.id}/payment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!paymentResponse.ok) {
        const errorText = await paymentResponse.text();
        console.error("Payment error response:", errorText);
        throw new Error("Error al procesar el pago: " + errorText);
      }

      const paymentResult = await paymentResponse.json();
      console.log("Pago procesado:", paymentResult);

      // Paso 3: Redirigir a página de éxito
      window.location.href = `/order-success.html?orderId=${order.id}`;
    } catch (error) {
      console.error("Error in reservation process:", error);
      showError(
        error.message || "No se pudo procesar la reserva. Intenta de nuevo."
      );
      reserveButton.disabled = false;
      reserveButton.textContent = "Reservar Asientos";
    }
  });

  function showError(message) {
    eventNameEl.textContent = "Error";
    seatMapEl.innerHTML = "";
    errorMessageEl.textContent = message;
  }

  // Inicializar el resumen de la orden
  updateOrderSummary();
});
d;
