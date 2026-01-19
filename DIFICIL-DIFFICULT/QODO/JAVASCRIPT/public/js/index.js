async function load() {
  const res = await fetch("/events");
  const events = await res.json();
  const c = document.getElementById("events");
  c.innerHTML = "";

  if (events.length === 0) {
    c.innerHTML =
      '<p style="color: #999; text-align: center; padding: 2rem;">No hay eventos disponibles</p>';
    return;
  }

  for (const e of events) {
    const div = document.createElement("div");
    div.className = "card";

    const date = new Date(e.startAt);
    const formattedDate = date.toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    let statusBadge = `<span class="badge info">${e.status}</span>`;
    if (e.status === "EN VENTA")
      statusBadge = `<span class="badge success">✓ En Venta</span>`;
    if (e.status === "AGOTADO")
      statusBadge = `<span class="badge danger">✕ Agotado</span>`;
    if (e.status === "EN ESPERA")
      statusBadge = `<span class="badge warning">⏳ En Espera</span>`;

    div.innerHTML = `
      <h3 style="margin-top: 0; margin-bottom: 0.5rem;">${e.name}</h3>
      <p style="color: #666; margin: 0.5rem 0; font-size: 0.9rem;">📅 ${formattedDate}</p>
      <p style="margin: 0.5rem 0 1rem 0;">${statusBadge}</p>
      <a href="/event.html?id=${e.id}" style="display: inline-block; padding: 0.75rem 1.5rem; background: var(--primary); color: #fff; border-radius: 6px; font-weight: 600; text-decoration: none; transition: all 0.3s;">
        🎫 Comprar Entradas
      </a>
    `;
    c.appendChild(div);
  }
}
load();
