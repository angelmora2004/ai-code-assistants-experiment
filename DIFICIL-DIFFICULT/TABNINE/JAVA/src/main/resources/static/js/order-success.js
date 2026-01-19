document.addEventListener("DOMContentLoaded", () => {
  const finalOrderDetailsEl = document.getElementById("final-order-details");

  const params = new URLSearchParams(window.location.search);
  const orderId = params.get("orderId");

  if (!orderId) {
    finalOrderDetailsEl.innerHTML =
      '<p class="error-message">No se encontró el ID de la orden.</p>';
    return;
  }

  // Obtener token del localStorage
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  fetch(`/api/orders/${orderId}`, { headers })
    .then((response) => {
      if (!response.ok) {
        throw new Error(
          "No se pudo cargar el resumen de la orden. Status: " + response.status
        );
      }
      return response.json();
    })
    .then((order) => {
      renderFinalOrderDetails(order);
    })
    .catch((error) => {
      console.error("Error fetching final order details:", error);
      finalOrderDetailsEl.innerHTML = `<p class="error-message">${error.message}</p>`;
    });

  function renderFinalOrderDetails(order) {
    const seatsList = order.seats
      ? order.seats
          .map((seat) => `<li>Asiento ${seat.seatNumber}</li>`)
          .join("")
      : "<li>Sin asientos específicos</li>";

    finalOrderDetailsEl.innerHTML = `
            <p><strong>Número de Orden:</strong> ${order.id}</p>
            <p><strong>Evento:</strong> ${
              order.eventName || order.event?.name || "N/A"
            }</p>
            <p><strong>Asientos Reservados:</strong></p>
            <ul>${seatsList}</ul>
            <p><strong>Total Pagado:</strong> €${(
              order.totalAmount ||
              order.totalPrice ||
              0
            ).toFixed(2)}</p>
            <p><strong>Estado:</strong> <span class="status-confirmed">${
              order.status
            }</span></p>
        `;
  }
});
