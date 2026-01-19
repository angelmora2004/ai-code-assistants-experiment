// Check authentication and authorization
async function checkAuth() {
  try {
    const res = await fetch("/auth/me", { credentials: "include", cache: "no-store" });
    const authCheck = document.getElementById("auth-check");
    const adminContent = document.getElementById("admin-content");

    // Verificar si la respuesta es exitosa
    if (!res.ok) {
      authCheck.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem;">
          <h2>🔐 Acceso Denegado</h2>
          <p style="color: #666; margin: 1rem 0;">Debes iniciar sesión para acceder al panel de administración.</p>
          <a href="/login.html" style="display: inline-block; padding: 0.75rem 1.5rem; background: var(--primary); color: #fff; border-radius: 6px; font-weight: 600; text-decoration: none;">
            Ir a Login
          </a>
        </div>
      `;
      return;
    }

    const user = await res.json();

    if (!user || !user.id) {
      authCheck.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem;">
          <h2>🔐 Acceso Denegado</h2>
          <p style="color: #666; margin: 1rem 0;">Debes iniciar sesión para acceder al panel de administración.</p>
          <a href="/login.html" style="display: inline-block; padding: 0.75rem 1.5rem; background: var(--primary); color: #fff; border-radius: 6px; font-weight: 600; text-decoration: none;">
            Ir a Login
          </a>
        </div>
      `;
      return;
    }

    if (user.role !== "ADMIN") {
      authCheck.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem;">
          <h2>⛔ Acceso Restringido</h2>
          <p style="color: #666; margin: 1rem 0;">Solo los administradores pueden acceder a este panel.</p>
          <p style="color: #999; font-size: 0.9rem;">Tu cuenta: ${user.email} (${user.role})</p>
          <a href="/" style="display: inline-block; padding: 0.75rem 1.5rem; background: var(--primary); color: #fff; border-radius: 6px; font-weight: 600; text-decoration: none;">
            Volver al Inicio
          </a>
        </div>
      `;
      return;
    }

    // User is admin, show the content
    authCheck.innerHTML = `<div class="card" style="text-align: center; padding: 1rem; background: #e8f5e9; border-left: 4px solid var(--secondary);">✓ Bienvenido ${user.name} - Panel de Administración</div>`;

    // Update header nav for admin
    const nav = document.querySelector("header nav");
    if (nav) {
      nav.innerHTML = `
        <a href="/" style="margin-right: auto;">🏠 Inicio</a>
        <span style="color: #fff; display: flex; align-items: center; gap: 1rem; white-space: nowrap;">
          <span style="font-size: 0.9rem;">👤 ${user.name}</span>
          <span style="font-size: 0.8rem; opacity: 0.8;">(${user.role})</span>
          <button id="logout-btn" style="background: var(--danger); padding: 0.5rem 1rem; cursor: pointer; border: none; color: #fff; border-radius: 4px; font-weight: 500; transition: all 0.3s;">🚪 Cerrar</button>
        </span>
      `;

      const logoutBtn = document.getElementById("logout-btn");
      logoutBtn.addEventListener("click", async () => {
        await fetch("/auth/logout", { method: "POST", credentials: "include" });
        location.href = "/";
      });
      logoutBtn.addEventListener("mouseover", (e) => {
        e.target.style.background = "#c62828";
      });
      logoutBtn.addEventListener("mouseout", (e) => {
        e.target.style.background = "var(--danger)";
      });
    }

    adminContent.style.display = "block";
    loadVenues();
    loadEvents();
    setupFormListeners();
  } catch (err) {
    const authCheck = document.getElementById("auth-check");
    authCheck.innerHTML =
      '<div class="card" style="text-align: center; color: var(--danger);">✕ Error al verificar autenticación</div>';
  }
}

async function loadVenues() {
  try {
    const res = await fetch("/admin/venues", { credentials: "include" });
    if (!res.ok) throw new Error("Error al cargar salas");
    const v = await res.json();
    const c = document.getElementById("venues");
    if (v.length === 0) {
      c.innerHTML =
        '<p style="color: #999; text-align: center;">No hay salas creadas</p>';
      return;
    }
    c.innerHTML = "";
    for (const venue of v) {
      const div = document.createElement("div");
      div.className = "card";
      div.innerHTML = `
        <h3>${venue.name}</h3>
        <p><strong>ID:</strong> <code style="background: #f5f5f5; padding: 0.25rem 0.5rem;">${
          venue.id
        }</code></p>
        <p><strong>Disposición:</strong> <pre style="background: #f5f5f5; padding: 1rem; overflow: auto; border-radius: 4px; font-size: 0.85rem;">${JSON.stringify(
          venue.layout,
          null,
          2
        )}</pre></p>
      `;
      c.appendChild(div);
    }
  } catch (err) {
    document.getElementById("venues").innerHTML =
      '<p style="color: var(--danger);">✕ Error al cargar salas</p>';
  }
}

async function loadEvents() {
  try {
    const res = await fetch("/admin/events", { credentials: "include" });
    if (!res.ok) throw new Error("Error al cargar eventos");
    const events = await res.json();
    const c = document.getElementById("events");
    if (events.length === 0) {
      c.innerHTML =
        '<p style="color: #999; text-align: center;">No hay eventos creados</p>';
      return;
    }
    c.innerHTML = "";
    for (const event of events) {
      const div = document.createElement("div");
      div.className = "card";
      const date = new Date(event.startAt);
      const formattedDate = date.toLocaleDateString("es-ES", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      let statusBadge = `<span class="badge info">${event.status}</span>`;
      if (event.status === "EN VENTA")
        statusBadge = `<span class="badge success">✓ En Venta</span>`;
      if (event.status === "AGOTADO")
        statusBadge = `<span class="badge danger">✕ Agotado</span>`;
      div.innerHTML = `
        <h3>${event.name}</h3>
        <p><strong>ID:</strong> <code style="background: #f5f5f5; padding: 0.25rem 0.5rem;">${
          event.id
        }</code></p>
        <p><strong>Fecha:</strong> ${formattedDate}</p>
        <p><strong>Estado:</strong> ${statusBadge}</p>
        <p><strong>Alta Demanda:</strong> ${
          event.highDemand ? "⭐ Sí" : "No"
        }</p>
      `;
      c.appendChild(div);
    }
  } catch (err) {
    document.getElementById("events").innerHTML =
      '<p style="color: var(--danger);">✕ Error al cargar eventos</p>';
  }
}

function showMsg(msg, type, targetId) {
  const el = document.getElementById(targetId);
  el.textContent = msg;
  el.className = `msg ${type} show`;
  setTimeout(() => (el.className = ""), 5000);
}

function setupFormListeners() {
  const fv = document.getElementById("fv");
  const fe = document.getElementById("fe");

  if (fv) {
    fv.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const data = Object.fromEntries(new FormData(e.target).entries());
        data.layout = JSON.parse(data.layout);
        const res = await fetch("/admin/venues", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
          credentials: "include",
        });
        if (res.ok) {
          showMsg("✓ Sala creada exitosamente", "success", "msg-venue");
          e.target.reset();
          await loadVenues();
        } else {
          showMsg("✕ Error al crear sala", "error", "msg-venue");
        }
      } catch (err) {
        showMsg("✕ Error: " + err.message, "error", "msg-venue");
      }
    });
  }

  if (fe) {
    fe.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const data = Object.fromEntries(new FormData(e.target).entries());
        data.highDemand = !!data.highDemand;
        data.pricing = data.pricing ? JSON.parse(data.pricing) : [];
        const res = await fetch("/admin/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
          credentials: "include",
        });
        if (res.ok) {
          showMsg("✓ Evento creado exitosamente", "success", "msg-event");
          e.target.reset();
          await loadEvents();
        } else {
          showMsg("✕ Error al crear evento", "error", "msg-event");
        }
      } catch (err) {
        showMsg("✕ Error: " + err.message, "error", "msg-event");
      }
    });
  }
}

// Check authentication on page load
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", checkAuth);
} else {
  checkAuth();
}
