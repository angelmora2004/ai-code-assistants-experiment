const f = document.getElementById("f");
const msg = document.getElementById("msg");
f.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(f).entries());
  try {
    const res = await fetch("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      credentials: "include",
    });
    const j = await res.json();
    if (res.ok) {
      msg.textContent = "✓ Sesión iniciada correctamente. Redirigiendo...";
      msg.className = "msg success show";
      // Redirigir al panel de admin si el usuario es ADMIN
      const redirectUrl = j.role === "ADMIN" ? "/admin.html" : "/";
      setTimeout(() => (location.href = redirectUrl), 1000);
    } else {
      msg.textContent = "✕ " + (j.error || "Error al iniciar sesión");
      msg.className = "msg error show";
    }
  } catch (err) {
    msg.textContent = "✕ Error de conexión";
    msg.className = "msg error show";
  }
});
