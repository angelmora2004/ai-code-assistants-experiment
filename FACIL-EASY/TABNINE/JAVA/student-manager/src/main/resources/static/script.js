
document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'http://localhost:8080/api/students';
    const studentList = document.getElementById('student-list');
    const createStudentForm = document.getElementById('create-student-form');
    const filterForm = document.getElementById('filter-form');
    const clearFilterBtn = document.getElementById('clear-filter');

    // Función para obtener y mostrar estudiantes
    const fetchStudents = async (url = API_URL) => {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error('La respuesta de la red no fue correcta');
            }
            const students = await response.json();
            renderStudents(students);
        } catch (error) {
            console.error('Error al obtener estudiantes:', error);
            studentList.innerHTML = '<p>Error al cargar los estudiantes.</p>';
        }
    };

    // Función para renderizar la lista de estudiantes
    const renderStudents = (students) => {
        studentList.innerHTML = '';
        if (students.length === 0) {
            studentList.innerHTML = '<p>No se encontraron estudiantes.</p>';
            return;
        }

        students.forEach(student => {
            const average = student.averageGrade ? student.averageGrade.toFixed(2) : 'N/A';
            const studentItem = document.createElement('div');
            studentItem.className = 'student-item';
            studentItem.innerHTML = `
                <div class="student-details">
                    <div>
                        <strong>${student.name}</strong> (${student.email})
                        <br>
                        <span class="average">Promedio: ${average}</span>
                    </div>
                    <button class="delete-btn" data-id="${student.id}">Eliminar</button>
                </div>
                <p>Notas: ${student.grades.map(g => g.score).join(', ') || 'Sin notas'}</p>
                <form class="grade-form" data-id="${student.id}">
                    <input type="number" class="grade-input" placeholder="Nota" step="0.1" required>
                    <button type="submit">Agregar Nota</button>
                </form>
            `;
            studentList.appendChild(studentItem);
        });
    };

    // Evento para crear un nuevo estudiante
    createStudentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, grades: [] })
            });
            if (response.ok) {
                createStudentForm.reset();
                fetchStudents();
            } else {
                console.error('Error al crear estudiante');
            }
        } catch (error) {
            console.error('Error de red:', error);
        }
    });

    // Evento para agregar una nota
    studentList.addEventListener('submit', async (e) => {
        if (e.target.classList.contains('grade-form')) {
            e.preventDefault();
            const studentId = e.target.dataset.id;
            const score = parseFloat(e.target.querySelector('.grade-input').value);

            if (isNaN(score)) return;

            try {
                const response = await fetch(`${API_URL}/${studentId}/grades`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ score })
                });
                if (response.ok) {
                    fetchStudents();
                } else {
                    console.error('Error al agregar nota');
                }
            } catch (error) {
                console.error('Error de red:', error);
            }
        }
    });
    
    // Evento para eliminar un estudiante
    studentList.addEventListener('click', async (e) => {
        if (e.target.classList.contains('delete-btn')) {
            const studentId = e.target.dataset.id;
            if (confirm('¿Estás seguro de que quieres eliminar a este estudiante?')) {
                try {
                    const response = await fetch(`${API_URL}/${studentId}`, {
                        method: 'DELETE'
                    });
                    if (response.ok) {
                        fetchStudents();
                    } else {
                        console.error('Error al eliminar estudiante');
                    }
                } catch (error) {
                    console.error('Error de red:', error);
                }
            }
        }
    });

    // Evento para filtrar estudiantes
    filterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const average = document.getElementById('average-filter').value;
        if (average) {
            fetchStudents(`${API_URL}/filter?average=${average}`);
        }
    });

    // Evento para limpiar el filtro
    clearFilterBtn.addEventListener('click', () => {
        document.getElementById('average-filter').value = '';
        fetchStudents();
    });

    // Carga inicial de estudiantes
    fetchStudents();
});
