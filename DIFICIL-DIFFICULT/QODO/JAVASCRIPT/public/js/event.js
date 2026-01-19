const params = new URLSearchParams(location.search);
const eventId = params.get("id");
let selected = new Set();
let currentHold = null;
let expiresAt = null;

async function load() {
  try {
    const e = await (await fetch(`/events/${eventId}`)).json();
    const date = new Date(e.startAt);
    const formattedDate = date.toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    document.getElementById(
      "title"
    ).textContent = `${e.name} - ${formattedDate}`;

    const seats = await (await fetch(`/events/${eventId}/seats`)).json();
    render(seats);
    const es = new EventSource(`/events/${eventId}/stream`);
    es.addEventListener("SeatHeld", onEvt);
    es.addEventListener("SeatReleased", onEvt);
    es.addEventListener("SeatSold", onEvt);
    es.addEventListener("EventSoldOut", onEvt);
  } catch (err) {
    document.getElementById("seatmap").innerHTML =
      '<p style="color: var(--danger); text-align: center;">✕ Error al cargar el evento</p>';
  }
}

function onEvt() {
  reloadSeats();
}

async function reloadSeats() {
  try {
    const seats = await (await fetch(`/events/${eventId}/seats`)).json();
    render(seats);
  } catch (err) {
    console.error("Error reloading seats:", err);
  }
}

function render(seats) {
  const map = document.getElementById("seatmap");
  map.innerHTML = "";
  const bySection = {};
  for (const s of seats) {
    const key = s.section + "-" + s.row;
    if (!bySection[key]) bySection[key] = [];
    bySection[key].push(s);
  }
  Object.keys(bySection).forEach((k) =>
    bySection[k].sort((a, b) => a.number - b.number)
  );
  for (const [key, row] of Object.entries(bySection)) {
    const div = document.createElement("div");
    div.className = "grid-row";
    const label = document.createElement("span");
    label.textContent = key;
    div.appendChild(label);
    for (const s of row) {
      const cell = document.createElement("span");
      cell.className = "seat " + s.status;
      cell.title = `${s.section}-${s.row}-${s.number}`;
      cell.dataset.id = s.seat_id;
      cell.textContent = s.number;
      if (s.status === "AVAILABLE") {
        cell.style.cursor = "pointer";
        cell.addEventListener("click", () => {
          if (selected.has(s.seat_id)) {
            selected.delete(s.seat_id);
            cell.style.outline = "";
          } else if (selected.size < 6) {
            selected.add(s.seat_id);
            cell.style.outline = "3px solid #fff";
            cell.style.boxShadow = "0 0 0 1px var(--primary)";
          }
        });
      }
      div.appendChild(cell);
    }
    map.appendChild(div);
  }
}

document.getElementById("holdBtn").addEventListener("click", async () => {
  const seatIds = Array.from(selected);
  if (seatIds.length === 0) {
    showMsg("⚠️ Por favor selecciona al menos un asiento", "warning");
    return;
  }
  try {
    const res = await fetch(`/events/${eventId}/holds`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seatIds }),
      credentials: "include",
    });
    const j = await res.json();
    if (res.ok) {
      currentHold = j.holdId;
      expiresAt = j.expiresAt;
      showMsg("✓ ¡Reserva creada exitosamente!", "success");
      countdown();
    } else {
      const errorMsg =
        (j.error || "Error") +
        (j.conflicts ? " - Conflictos: " + j.conflicts.join(", ") : "");
      showMsg("✕ " + errorMsg, "error");
    }
  } catch (err) {
    showMsg("✕ Error de conexión", "error");
  }
});

document.getElementById("releaseBtn").addEventListener("click", async () => {
  if (!currentHold) {
    showMsg("⚠️ No hay reserva activa", "warning");
    return;
  }
  try {
    const res = await fetch(`/holds/${currentHold}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      currentHold = null;
      expiresAt = null;
      document.getElementById("ttl").style.display = "none";
      showMsg("✓ Reserva liberada", "success");
      reloadSeats();
    } else {
      showMsg("✕ Error al liberar la reserva", "error");
    }
  } catch (err) {
    showMsg("✕ Error de conexión", "error");
  }
});

document.getElementById("confirmBtn").addEventListener("click", async () => {
  if (!currentHold) {
    showMsg("⚠️ No hay reserva activa", "warning");
    return;
  }
  try {
    const idemKey = `order-${currentHold}-${Date.now()}`;
    const res = await fetch(`/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Idempotency-Key": idemKey,
      },
      body: JSON.stringify({ holdId: currentHold }),
      credentials: "include",
    });
    const j = await res.json();
    if (res.ok) {
      showMsg("✓ ¡Orden creada! Procesando pago...", "success");
      setTimeout(() => {
        location.href = `/order.html?id=${j.id}`;
      }, 1500);
    } else {
      showMsg("✕ " + (j.error || "Error al crear la orden"), "error");
    }
  } catch (err) {
    showMsg("✕ Error de conexión", "error");
  }
});

function showMsg(text, type) {
  const msg = document.getElementById("msg");
  msg.textContent = text;
  msg.className = `msg ${type} show`;
}

function countdown() {
  if (!expiresAt) return;
  const ttlSpan = document.getElementById("ttl");
  ttlSpan.style.display = "block";
  function tick() {
    if (!expiresAt) {
      ttlSpan.style.display = "none";
      return;
    }
    const ms = new Date(expiresAt) - new Date();
    if (ms <= 0) {
      ttlSpan.textContent = "⏰ Expirado";
      return;
    }
    const s = Math.floor(ms / 1000);
    ttlSpan.textContent = `⏳ Tiempo: ${s}s`;
    requestAnimationFrame(() => setTimeout(tick, 250));
  }
  tick();
}

async function pickBest(n) {
  try {
    const res = await fetch(`/events/${eventId}/best?count=${n}`);
    const j = await res.json();
    selected = new Set(j.seatIds);
    render(await (await fetch(`/events/${eventId}/seats`)).json());
    showMsg(`✓ Se seleccionaron los ${n} mejores asientos`, "success");
  } catch (err) {
    showMsg("✕ Error al obtener mejores asientos", "error");
  }
}

const bestBtn = document.createElement("button");
bestBtn.textContent = "⭐ Mejores 3 Asientos";
bestBtn.className = "success";
bestBtn.addEventListener("click", () => pickBest(3));
document.querySelector("main .controls").appendChild(bestBtn);

load();
