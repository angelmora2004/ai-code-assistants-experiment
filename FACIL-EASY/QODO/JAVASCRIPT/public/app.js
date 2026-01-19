const API = '/api';

async function fetchJSON(url, options) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json().catch(() => ({}));
}

async function loadStudents() {
  const rows = await fetchJSON(`${API}/students`);
  renderTable(rows);
}

function renderTable(rows) {
  const tbody = document.querySelector('#students-table tbody');
  tbody.innerHTML = '';
  for (const r of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.id}</td>
      <td>${r.name}</td>
      <td>${r.email}</td>
      <td>${Number(r.average).toFixed(2)}</td>
      <td>${r.grades_count ?? (r.grades ? r.grades.length : 0)}</td>
      <td class="actions">
        <button class="view" data-id="${r.id}">Ver</button>
        <button class="delete" data-id="${r.id}">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

async function createStudent(e) {
  e.preventDefault();
  const name = document.getElementById('student-name').value.trim();
  const email = document.getElementById('student-email').value.trim();
  if (!name || !email) return;
  await fetchJSON(`${API}/students`, { method: 'POST', body: JSON.stringify({ name, email }) });
  e.target.reset();
  await loadStudents();
}

async function addGrade(e) {
  e.preventDefault();
  const student_id = Number(document.getElementById('grade-student-id').value);
  const value = Number(document.getElementById('grade-value').value);
  await fetchJSON(`${API}/grades`, { method: 'POST', body: JSON.stringify({ student_id, value }) });
  e.target.reset();
  await loadStudents();
}

async function filterByAverage(e) {
  e.preventDefault();
  const min = Number(document.getElementById('min-average').value);
  const rows = await fetchJSON(`${API}/students/filter/min-average/${min}`);
  renderTable(rows);
}

function wireEvents() {
  document.getElementById('create-student-form').addEventListener('submit', createStudent);
  document.getElementById('add-grade-form').addEventListener('submit', addGrade);
  document.getElementById('filter-form').addEventListener('submit', filterByAverage);
  document.getElementById('refresh').addEventListener('click', loadStudents);

  document.querySelector('#students-table tbody').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    if (btn.classList.contains('delete')) {
      await fetchJSON(`${API}/students/${id}`, { method: 'DELETE' });
      await loadStudents();
    } else if (btn.classList.contains('view')) {
      const s = await fetchJSON(`${API}/students/${id}`);
      alert(`Estudiante: ${s.name}\nEmail: ${s.email}\nPromedio: ${Number(s.average).toFixed(2)}\nNotas: ${s.grades.map(g => g.value).join(', ')}`);
    }
  });
}

window.addEventListener('DOMContentLoaded', async () => {
  wireEvents();
  await loadStudents();
});
