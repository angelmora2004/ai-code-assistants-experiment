const params = new URLSearchParams(location.search);
const id = params.get("id");
const pos = document.getElementById("pos");
const adm = document.getElementById("adm");

const es = new EventSource(`/queue/${id}/stream`);
es.addEventListener("QueueUpdate", (ev) => {
  const d = JSON.parse(ev.data);
  pos.textContent = d.position || "-";

  if (d.admitted) {
    adm.innerHTML = "✓ ¡Admitido! Ya puedes seleccionar asientos.";
    adm.style.background = "#e8f5e9";
    adm.style.color = "var(--secondary)";
  } else {
    adm.innerHTML =
      "⏳ Esperando admisión... Tu posición: <strong>" +
      (d.position || "-") +
      "</strong>";
    adm.style.background = "#fff3e0";
    adm.style.color = "var(--warning)";
  }
});

es.onerror = () => {
  adm.innerHTML = "⚠️ Error de conexión con la cola";
  adm.style.background = "#ffebee";
  adm.style.color = "var(--danger)";
};
