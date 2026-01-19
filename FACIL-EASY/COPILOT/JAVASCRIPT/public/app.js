// API Base URL
const API_URL = "http://localhost:3000/api";

// Estado global
let estudianteActual = null;
let estudianteSeleccionado = null;

// Elementos del DOM
const formEstudiante = document.getElementById("formEstudiante");
const formNota = document.getElementById("formNota");
const listaEstudiantes = document.getElementById("listaEstudiantes");
const modalNotas = document.getElementById("modalNotas");
const closeModal = document.querySelector(".close");
const btnCancelar = document.getElementById("btnCancelar");
const btnFiltrar = document.getElementById("btnFiltrar");
const btnLimpiarFiltro = document.getElementById("btnLimpiarFiltro");

// Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  cargarEstudiantes();

  formEstudiante.addEventListener("submit", handleSubmitEstudiante);
  formNota.addEventListener("submit", handleSubmitNota);
  btnCancelar.addEventListener("click", cancelarEdicion);
  btnFiltrar.addEventListener("click", filtrarEstudiantes);
  btnLimpiarFiltro.addEventListener("click", cargarEstudiantes);

  closeModal.onclick = cerrarModal;
  window.onclick = (event) => {
    if (event.target === modalNotas) {
      cerrarModal();
    }
  };
});

// ==================== ESTUDIANTES ====================

// Cargar todos los estudiantes
async function cargarEstudiantes() {
  try {
    listaEstudiantes.innerHTML =
      '<p class="loading">Cargando estudiantes...</p>';

    const response = await fetch(`${API_URL}/estudiantes/promedio`);
    const data = await response.json();

    if (data.success) {
      mostrarEstudiantes(data.data);
    } else {
      throw new Error(data.message);
    }
  } catch (error) {
    console.error("Error:", error);
    mostrarToast("Error al cargar estudiantes", "error");
    listaEstudiantes.innerHTML =
      '<p class="empty-state">Error al cargar estudiantes</p>';
  }
}

// Mostrar estudiantes en el DOM
function mostrarEstudiantes(estudiantes) {
  if (estudiantes.length === 0) {
    listaEstudiantes.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📚</div>
                <p>No hay estudiantes registrados</p>
            </div>
        `;
    return;
  }

  listaEstudiantes.innerHTML = estudiantes
    .map((estudiante) => {
      const promedio = parseFloat(estudiante.promedio);
      const promedioClase =
        promedio >= 70
          ? "promedio-alto"
          : promedio >= 50
          ? "promedio-medio"
          : "promedio-bajo";

      return `
            <div class="estudiante-card">
                <h3>👤 ${estudiante.nombre}</h3>
                <p>📧 ${estudiante.correo}</p>
                <p>📊 Cantidad de notas: <strong>${
                  estudiante.cantidad_notas || 0
                }</strong></p>
                <div class="promedio-badge ${promedioClase}">
                    Promedio: ${promedio.toFixed(2)}
                </div>
                <div class="estudiante-actions">
                    <button class="btn btn-info btn-small" onclick="abrirModalNotas(${
                      estudiante.id
                    })">
                        📝 Ver Notas
                    </button>
                    <button class="btn btn-primary btn-small" onclick="editarEstudiante(${
                      estudiante.id
                    })">
                        ✏️ Editar
                    </button>
                    <button class="btn btn-danger btn-small" onclick="eliminarEstudiante(${
                      estudiante.id
                    }, '${estudiante.nombre}')">
                        🗑️ Eliminar
                    </button>
                </div>
            </div>
        `;
    })
    .join("");
}

// Crear o actualizar estudiante
async function handleSubmitEstudiante(e) {
  e.preventDefault();

  const id = document.getElementById("estudianteId").value;
  const nombre = document.getElementById("nombre").value.trim();
  const correo = document.getElementById("correo").value.trim();

  if (!nombre || !correo) {
    mostrarToast("Por favor completa todos los campos", "error");
    return;
  }

  try {
    const url = id ? `${API_URL}/estudiantes/${id}` : `${API_URL}/estudiantes`;
    const method = id ? "PUT" : "POST";

    const response = await fetch(url, {
      method: method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ nombre, correo }),
    });

    const data = await response.json();

    if (data.success) {
      mostrarToast(data.message, "success");
      formEstudiante.reset();
      document.getElementById("estudianteId").value = "";
      document.getElementById("btnTexto").textContent = "➕ Crear Estudiante";
      btnCancelar.style.display = "none";
      cargarEstudiantes();
    } else {
      mostrarToast(data.message, "error");
    }
  } catch (error) {
    console.error("Error:", error);
    mostrarToast("Error al guardar estudiante", "error");
  }
}

// Editar estudiante
async function editarEstudiante(id) {
  try {
    const response = await fetch(`${API_URL}/estudiantes/${id}`);
    const data = await response.json();

    if (data.success) {
      document.getElementById("estudianteId").value = data.data.id;
      document.getElementById("nombre").value = data.data.nombre;
      document.getElementById("correo").value = data.data.correo;
      document.getElementById("btnTexto").textContent =
        "💾 Actualizar Estudiante";
      btnCancelar.style.display = "inline-block";

      // Scroll al formulario
      formEstudiante.scrollIntoView({ behavior: "smooth" });
    } else {
      mostrarToast(data.message, "error");
    }
  } catch (error) {
    console.error("Error:", error);
    mostrarToast("Error al cargar datos del estudiante", "error");
  }
}

// Cancelar edición
function cancelarEdicion() {
  formEstudiante.reset();
  document.getElementById("estudianteId").value = "";
  document.getElementById("btnTexto").textContent = "➕ Crear Estudiante";
  btnCancelar.style.display = "none";
}

// Eliminar estudiante
async function eliminarEstudiante(id, nombre) {
  if (
    !confirm(
      `¿Estás seguro de eliminar a ${nombre}? Esta acción también eliminará todas sus notas.`
    )
  ) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/estudiantes/${id}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (data.success) {
      mostrarToast(data.message, "success");
      cargarEstudiantes();
    } else {
      mostrarToast(data.message, "error");
    }
  } catch (error) {
    console.error("Error:", error);
    mostrarToast("Error al eliminar estudiante", "error");
  }
}

// Filtrar estudiantes por promedio
async function filtrarEstudiantes() {
  const minPromedio = document.getElementById("promedioMinimo").value;

  if (!minPromedio || minPromedio < 0 || minPromedio > 100) {
    mostrarToast("Por favor ingresa un promedio válido (0-100)", "error");
    return;
  }

  try {
    listaEstudiantes.innerHTML =
      '<p class="loading">Filtrando estudiantes...</p>';

    const response = await fetch(
      `${API_URL}/estudiantes/filtrar?minPromedio=${minPromedio}`
    );
    const data = await response.json();

    if (data.success) {
      if (data.data.length === 0) {
        listaEstudiantes.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔍</div>
                        <p>No se encontraron estudiantes con promedio mayor o igual a ${minPromedio}</p>
                    </div>
                `;
      } else {
        mostrarEstudiantes(data.data);
        mostrarToast(
          `Se encontraron ${data.data.length} estudiante(s)`,
          "info"
        );
      }
    } else {
      throw new Error(data.message);
    }
  } catch (error) {
    console.error("Error:", error);
    mostrarToast("Error al filtrar estudiantes", "error");
  }
}

// ==================== NOTAS ====================

// Abrir modal de notas
async function abrirModalNotas(estudianteId) {
  estudianteSeleccionado = estudianteId;
  modalNotas.style.display = "block";

  await cargarDatosEstudiante(estudianteId);
  await cargarNotas(estudianteId);
  await cargarEstadisticas(estudianteId);
}

// Cerrar modal
function cerrarModal() {
  modalNotas.style.display = "none";
  formNota.reset();
  estudianteSeleccionado = null;
}

// Cargar datos del estudiante
async function cargarDatosEstudiante(estudianteId) {
  try {
    const response = await fetch(`${API_URL}/estudiantes/${estudianteId}`);
    const data = await response.json();

    if (data.success) {
      document.getElementById("modalNombreEstudiante").textContent =
        data.data.nombre;
      document.getElementById("modalCorreoEstudiante").textContent =
        data.data.correo;
    }
  } catch (error) {
    console.error("Error:", error);
  }
}

// Cargar notas del estudiante
async function cargarNotas(estudianteId) {
  try {
    const response = await fetch(`${API_URL}/notas/estudiante/${estudianteId}`);
    const data = await response.json();

    const listaNotas = document.getElementById("listaNotas");

    if (data.success) {
      if (data.data.length === 0) {
        listaNotas.innerHTML =
          '<p class="empty-state">No hay notas registradas</p>';
      } else {
        listaNotas.innerHTML = data.data
          .map((nota) => {
            const fecha = new Date(nota.fecha_creacion).toLocaleString("es-ES");
            return `
                        <div class="nota-item">
                            <div>
                                <div class="nota-valor">📊 ${parseFloat(
                                  nota.nota
                                ).toFixed(2)}</div>
                                <div class="nota-fecha">📅 ${fecha}</div>
                            </div>
                            <button class="btn btn-danger btn-small" onclick="eliminarNota(${
                              nota.id
                            })">
                                🗑️
                            </button>
                        </div>
                    `;
          })
          .join("");
      }
    }
  } catch (error) {
    console.error("Error:", error);
    document.getElementById("listaNotas").innerHTML =
      '<p class="empty-state">Error al cargar notas</p>';
  }
}

// Cargar estadísticas
async function cargarEstadisticas(estudianteId) {
  try {
    const response = await fetch(
      `${API_URL}/notas/estudiante/${estudianteId}/promedio`
    );
    const data = await response.json();

    if (data.success) {
      const { promedio, cantidad_notas, nota_minima, nota_maxima } = data.data;

      document.getElementById("promedioEstudiante").textContent =
        parseFloat(promedio).toFixed(2);
      document.getElementById("cantidadNotas").textContent = cantidad_notas;
      document.getElementById("notaMinima").textContent =
        cantidad_notas > 0 ? parseFloat(nota_minima).toFixed(2) : "-";
      document.getElementById("notaMaxima").textContent =
        cantidad_notas > 0 ? parseFloat(nota_maxima).toFixed(2) : "-";
    }
  } catch (error) {
    console.error("Error:", error);
  }
}

// Agregar nota
async function handleSubmitNota(e) {
  e.preventDefault();

  const nota = document.getElementById("nota").value;

  if (!nota || nota < 0 || nota > 100) {
    mostrarToast("Por favor ingresa una nota válida (0-100)", "error");
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}/notas/estudiante/${estudianteSeleccionado}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ nota: parseFloat(nota) }),
      }
    );

    const data = await response.json();

    if (data.success) {
      mostrarToast(data.message, "success");
      formNota.reset();
      await cargarNotas(estudianteSeleccionado);
      await cargarEstadisticas(estudianteSeleccionado);
      cargarEstudiantes(); // Actualizar la lista principal
    } else {
      mostrarToast(data.message, "error");
    }
  } catch (error) {
    console.error("Error:", error);
    mostrarToast("Error al agregar nota", "error");
  }
}

// Eliminar nota
async function eliminarNota(id) {
  if (!confirm("¿Estás seguro de eliminar esta nota?")) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/notas/${id}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (data.success) {
      mostrarToast(data.message, "success");
      await cargarNotas(estudianteSeleccionado);
      await cargarEstadisticas(estudianteSeleccionado);
      cargarEstudiantes(); // Actualizar la lista principal
    } else {
      mostrarToast(data.message, "error");
    }
  } catch (error) {
    console.error("Error:", error);
    mostrarToast("Error al eliminar nota", "error");
  }
}

// ==================== UTILIDADES ====================

// Mostrar notificación toast
function mostrarToast(mensaje, tipo = "info") {
  const toast = document.getElementById("toast");
  toast.textContent = mensaje;
  toast.className = `toast ${tipo} show`;

  setTimeout(() => {
    toast.className = "toast";
  }, 3000);
}
