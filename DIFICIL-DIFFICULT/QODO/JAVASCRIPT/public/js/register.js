const f = document.getElementById("f");
const msg = document.getElementById("msg");
f.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(f).entries());
  try {
    const res = await fetch("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const j = await res.json();
    if (res.ok) {
      msg.textContent =
        "✓ Cuenta creada exitosamente. Redirigiendo al login...";
      msg.className = "msg success show";
      setTimeout(() => (location.href = "/login.html"), 1500);
    } else {
      msg.textContent = "✕ " + (j.error || "Error al crear la cuenta");
      msg.className = "msg error show";
    }
  } catch (err) {
    msg.textContent = "✕ Error de conexión";
    msg.className = "msg error show";
  }
});
