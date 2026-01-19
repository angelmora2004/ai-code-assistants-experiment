
document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'http://localhost:3000';

    // --- Elementos del DOM ---
    const createStudentForm = document.getElementById('create-student-form');
    const addGradeForm = document.getElementById('add-grade-form');
    const filterForm = document.getElementById('filter-form');
    const resetFilterBtn = document.getElementById('reset-filter');

    const studentNameInput = document.getElementById('student-name');
    const studentEmailInput = document.getElementById('student-email');
    const studentSelect = document.getElementById('student-select');
    const gradeValueInput = document.getElementById('grade-value');
    const averageFilterInput = document.getElementById('average-filter');

    const studentsContainer = document.getElementById('students-container');

    // --- Funciones de Renderizado ---
    const renderStudents = (students) => {
        studentsContainer.innerHTML = ''; // Limpiar contenedor
        studentSelect.innerHTML = '<option value="">Selecciona un estudiante</option>'; // Limpiar y resetear select

        if (students.length === 0) {
            studentsContainer.innerHTML = '<p>No se encontraron estudiantes.</p>';
            return;
        }

        students.forEach(student => {
            // Renderizar tarjeta de estudiante
            const studentCard = document.createElement('div');
            studentCard.className = 'student-card';
            
            const gradesList = student.grades && student.grades.length > 0
                ? `<ul class="grades-list">${student.grades.map(g => `<li>${parseFloat(g).toFixed(2)}</li>`).join('')}</ul>`
                : '<p>Sin notas registradas.</p>';

            studentCard.innerHTML = `
                <h3>${student.name}</h3>
                <p>${student.email}</p>
                ${gradesList}
                <p class="average">Promedio: ${parseFloat(student.average).toFixed(2)}</p>
            `;
            studentsContainer.appendChild(studentCard);

            // Poblar el select para agregar notas
            const option = document.createElement('option');
            option.value = student.id;
            option.textContent = student.name;
            studentSelect.appendChild(option);
        });
    };

    // --- Funciones de API ---
    const fetchStudents = async () => {
        try {
            const response = await fetch(`${API_URL}/students`);
            const students = await response.json();
            renderStudents(students);
        } catch (error) {
            console.error('Error al obtener estudiantes:', error);
            studentsContainer.innerHTML = '<p>Error al cargar los datos. Asegúrate de que el backend esté funcionando.</p>';
        }
    };

    // --- Event Listeners ---

    // Crear estudiante
    createStudentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = studentNameInput.value;
        const email = studentEmailInput.value;

        try {
            const response = await fetch(`${API_URL}/students`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email }),
            });
            if (response.ok) {
                createStudentForm.reset();
                fetchStudents(); // Recargar lista
            } else {
                alert('Error al crear el estudiante.');
            }
        } catch (error) {
            console.error('Error:', error);
        }
    });

    // Agregar nota
    addGradeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const studentId = studentSelect.value;
        const grade = gradeValueInput.value;

        if (!studentId) {
            alert('Por favor, selecciona un estudiante.');
            return;
        }

        try {
            const response = await fetch(`${API_URL}/students/${studentId}/grades`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ grade: parseFloat(grade) }),
            });
            if (response.ok) {
                addGradeForm.reset();
                fetchStudents(); // Recargar lista
            } else {
                alert('Error al agregar la nota.');
            }
        } catch (error) {
            console.error('Error:', error);
        }
    });

    // Filtrar estudiantes
    filterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const averageGt = averageFilterInput.value;

        try {
            const response = await fetch(`${API_URL}/students/filter?average_gt=${averageGt}`);
            const students = await response.json();
            // La API de filtro no devuelve las notas, solo el promedio.
            // Para mantener la consistencia visual, podríamos hacer otra llamada o ajustar el backend.
            // Por simplicidad, aquí renderizamos con la info que tenemos.
            renderStudents(students.map(s => ({...s, grades: []}))); // Mostramos sin lista de notas
        } catch (error) {
            console.error('Error al filtrar estudiantes:', error);
        }
    });

    // Resetear filtro
    resetFilterBtn.addEventListener('click', () => {
        filterForm.reset();
        fetchStudents();
    });

    // --- Carga Inicial ---
    fetchStudents();
});
