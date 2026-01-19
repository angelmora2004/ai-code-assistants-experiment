// Shared header functionality
async function initializeHeader() {
  try {
    const res = await fetch("/auth/me", { credentials: "include" });
    const user = await res.json();

    const navElement = document.querySelector("header nav");
    if (!navElement) return;

    // Remove old links and rebuild nav
    navElement.innerHTML = "";

    if (user) {
      // User is logged in - show user info and logout button
      navElement.innerHTML = `
        <a href="/" style="margin-right: auto;">🏠 Inicio</a>
        <span style="color: #fff; display: flex; align-items: center; gap: 1rem; white-space: nowrap;">
          <span style="font-size: 0.9rem;">👤 ${user.name}</span>
          <span style="font-size: 0.8rem; opacity: 0.8;">(${user.role})</span>
          <button id="logout-btn" style="background: var(--danger); padding: 0.5rem 1rem; cursor: pointer; border: none; color: #fff; border-radius: 4px; font-weight: 500; transition: all 0.3s;">🚪 Cerrar</button>
        </span>
      `;

      document
        .getElementById("logout-btn")
        .addEventListener("click", handleLogout);
      document
        .getElementById("logout-btn")
        .addEventListener("mouseover", (e) => {
          e.target.style.background = "#c62828";
        });
      document
        .getElementById("logout-btn")
        .addEventListener("mouseout", (e) => {
          e.target.style.background = "var(--danger)";
        });
    } else {
      // User is not logged in - show login/register links
      navElement.innerHTML = `
        <a href="/" style="margin-right: auto;">🏠 Inicio</a>
        <a href="/register.html">📝 Registro</a>
        <a href="/login.html">🔐 Login</a>
        <a href="/admin.html">⚙️ Admin</a>
      `;
    }
  } catch (err) {
    console.error("Error initializing header:", err);
  }
}

async function handleLogout() {
  try {
    await fetch("/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    // Redirect to home
    location.href = "/";
  } catch (err) {
    console.error("Error logging out:", err);
    alert("Error al cerrar sesión");
  }
}

// Initialize header on page load
document.addEventListener("DOMContentLoaded", initializeHeader);
