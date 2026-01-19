const API = "/api/students";

async function fetchStudents() {
  const res = await fetch(API);
  return await res.json();
}

async function getAverage(id) {
  const res = await fetch(`${API}/${id}/average`);
  const data = await res.json();
  return data.average ?? 0;
}

async function renderStudents(list) {
  const tbody = document.querySelector("#studentsTable tbody");
  tbody.innerHTML = "";
  for (const s of list) {
    const avg = await getAverage(s.id);
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${s.id}</td><td>${s.name}</td><td>${s.email}</td><td>${avg.toFixed(2)}</td>`;
    tbody.appendChild(tr);
  }
}

document.getElementById("refreshBtn").addEventListener("click", async () => {
  const list = await fetchStudents();
  renderStudents(list);
});

document.getElementById("createStudentForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  if (!name || !email) return;
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email }),
  });
  if (res.ok) {
    document.getElementById("createStudentForm").reset();
    const list = await fetchStudents();
    renderStudents(list);
  } else {
    alert("Error creando estudiante");
  }
});

document.getElementById("addGradesForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("studentId").value;
  const gradesStr = document.getElementById("grades").value;
  const grades = gradesStr
    .split(",")
    .map((s) => parseFloat(s.trim()))
    .filter((n) => !isNaN(n));
  const res = await fetch(`${API}/${id}/grades`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grades }),
  });
  if (res.ok) {
    document.getElementById("addGradesForm").reset();
    const list = await fetchStudents();
    renderStudents(list);
  } else {
    alert("Error agregando notas");
  }
});

document.getElementById("filterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const minAverage = parseFloat(document.getElementById("minAverage").value);
  const res = await fetch(`${API}/filter?minAverage=${minAverage}`);
  if (res.ok) {
    const list = await res.json();
    renderStudents(list);
  } else {
    alert("Error filtrando estudiantes");
  }
});

// initial load
(async () => {
  const list = await fetchStudents();
  renderStudents(list);
})();
