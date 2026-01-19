const params = new URLSearchParams(location.search);
const orderId = params.get("id");
const status = document.getElementById("status");

function getStatusDisplay(orderStatus) {
  const statusMap = {
    PENDING: { icon: "⏳", text: "Procesando Pago", badge: "warning" },
    PAID: { icon: "✓", text: "Pagado", badge: "success" },
    FAILED: { icon: "✕", text: "Pago Rechazado", badge: "danger" },
    EXPIRED: { icon: "⏰", text: "Expirado", badge: "danger" },
  };
  return (
    statusMap[orderStatus] || { icon: "?", text: "Desconocido", badge: "info" }
  );
}

function updateDisplay(orderStatus) {
  const info = getStatusDisplay(orderStatus);
  status.innerHTML = `
    <div style="text-align: center; padding: 2rem;">
      <div style="font-size: 2rem; margin-bottom: 1rem;">${info.icon}</div>
      <p style="font-size: 1.3rem; font-weight: 600; margin: 0.5rem 0;">${info.text}</p>
      <p style="color: #999; margin: 1rem 0;">ID de Orden: <code style="background: #f5f5f5; padding: 0.25rem 0.5rem; border-radius: 3px;">${orderId}</code></p>
      <span class="badge ${info.badge}" style="font-size: 1rem; padding: 0.5rem 1rem;">${orderStatus}</span>
    </div>
  `;
}

async function load() {
  try {
    const res = await fetch(`/orders/${orderId}`, { credentials: "include" });
    const j = await res.json();
    if (res.ok) updateDisplay(j.status);
    else {
      status.innerHTML = `<div style="padding: 2rem; text-align: center;"><p style="color: var(--danger);">✕ ${
        j.error || "Error al cargar la orden"
      }</p></div>`;
    }
  } catch (err) {
    status.innerHTML = `<div style="padding: 2rem; text-align: center;"><p style="color: var(--danger);">✕ Error de conexión</p></div>`;
  }
}

load();

const es = new EventSource(`/orders/${orderId}/stream`);
es.addEventListener("PaymentProcessing", () => updateDisplay("PENDING"));
es.addEventListener("PaymentSucceeded", () => updateDisplay("PAID"));
es.addEventListener("PaymentFailed", () => updateDisplay("FAILED"));
es.addEventListener("OrderExpired", () => updateDisplay("EXPIRED"));

es.onerror = () => {
  status.innerHTML = `<div style="padding: 2rem; text-align: center;"><p style="color: var(--danger);">⚠️ Error de conexión con el servidor</p></div>`;
};
