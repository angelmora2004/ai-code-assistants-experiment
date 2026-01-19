// Admin rooms management

let editingRoomId = null;

document.addEventListener('DOMContentLoaded', async () => {
    // Check if user is admin
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
        alert('Acceso denegado. Solo administradores.');
        window.location.href = '/rooms.html';
        return;
    }

    await loadRooms();

    document.getElementById('roomForm').addEventListener('submit', handleRoomSubmit);
    document.getElementById('cancelBtn').addEventListener('click', cancelEdit);
});

async function loadRooms() {
    try {
        const data = await fetchAPI('/api/rooms?page=0&size=100');
        displayRoomsList(data.rooms);
    } catch (error) {
        showError('error', 'Error al cargar salas: ' + error.message);
    }
}

function displayRoomsList(rooms) {
    const roomsList = document.getElementById('roomsList');
    
    if (rooms.length === 0) {
        roomsList.innerHTML = '<p>No hay salas creadas</p>';
        return;
    }

    roomsList.innerHTML = rooms.map(room => `
        <div class="room-card">
            <h3>${room.name}</h3>
            <p><strong>Capacidad:</strong> ${room.capacity} personas</p>
            <div class="room-resources">
                ${room.resources.map(r => `<span class="resource-tag">${r}</span>`).join('')}
            </div>
            <div style="margin-top: 15px; display: flex; gap: 10px;">
                <button class="btn btn-primary btn-small" onclick="editRoom(${room.id})">Editar</button>
                <button class="btn btn-danger btn-small" onclick="deleteRoom(${room.id})">Eliminar</button>
            </div>
        </div>
    `).join('');
}

async function handleRoomSubmit(e) {
    e.preventDefault();
    hideError('formError');

    const name = document.getElementById('name').value.trim();
    const capacity = parseInt(document.getElementById('capacity').value);
    const resourcesInput = document.getElementById('resources').value.trim();
    const resources = resourcesInput ? resourcesInput.split(',').map(r => r.trim()).filter(r => r) : [];

    if (!name || !capacity) {
        showError('formError', 'Por favor complete todos los campos obligatorios');
        return;
    }

    const roomData = { name, capacity, resources };

    try {
        if (editingRoomId) {
            await fetchAPI(`/api/rooms/${editingRoomId}`, {
                method: 'PATCH',
                body: JSON.stringify(roomData)
            });
            alert('Sala actualizada exitosamente');
        } else {
            await fetchAPI('/api/rooms', {
                method: 'POST',
                body: JSON.stringify(roomData)
            });
            alert('Sala creada exitosamente');
        }

        resetForm();
        await loadRooms();
    } catch (error) {
        showError('formError', error.message);
    }
}

async function editRoom(id) {
    try {
        const room = await fetchAPI(`/api/rooms/${id}`);
        
        document.getElementById('roomId').value = room.id;
        document.getElementById('name').value = room.name;
        document.getElementById('capacity').value = room.capacity;
        document.getElementById('resources').value = room.resources.join(', ');

        document.getElementById('formTitle').textContent = 'Editar Sala';
        document.getElementById('submitBtn').textContent = 'Actualizar Sala';
        document.getElementById('cancelBtn').style.display = 'inline-block';

        editingRoomId = id;

        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        showError('error', 'Error al cargar sala: ' + error.message);
    }
}

async function deleteRoom(id) {
    if (!confirm('¿Está seguro de que desea eliminar esta sala? Esta acción no se puede deshacer.')) {
        return;
    }

    try {
        await fetchAPI(`/api/rooms/${id}`, {
            method: 'DELETE'
        });
        alert('Sala eliminada exitosamente');
        await loadRooms();
    } catch (error) {
        showError('error', 'Error al eliminar sala: ' + error.message);
    }
}

function cancelEdit() {
    resetForm();
}

function resetForm() {
    document.getElementById('roomForm').reset();
    document.getElementById('roomId').value = '';
    document.getElementById('formTitle').textContent = 'Crear Nueva Sala';
    document.getElementById('submitBtn').textContent = 'Crear Sala';
    document.getElementById('cancelBtn').style.display = 'none';
    editingRoomId = null;
    hideError('formError');
}
