// Room detail page

let currentRoomId = null;

document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    currentRoomId = urlParams.get('id');

    if (!currentRoomId) {
        showError('error', 'ID de sala no especificado');
        return;
    }

    await loadRoomDetail();

    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('dateInput').value = today;

    document.getElementById('checkAvailabilityBtn').addEventListener('click', checkAvailability);
    document.getElementById('reservationForm').addEventListener('submit', createReservation);
});

async function loadRoomDetail() {
    try {
        const room = await fetchAPI(`/api/rooms/${currentRoomId}`);
        displayRoomDetail(room);
    } catch (error) {
        showError('error', 'Error al cargar detalles de la sala: ' + error.message);
    }
}

function displayRoomDetail(room) {
    const detailDiv = document.getElementById('roomDetail');
    detailDiv.innerHTML = `
        <div class="room-detail">
            <h1>${room.name}</h1>
            <p><strong>Capacidad:</strong> ${room.capacity} personas</p>
            <div class="room-resources">
                <strong>Recursos:</strong>
                ${room.resources.map(r => `<span class="resource-tag">${r}</span>`).join('')}
            </div>
        </div>
    `;
}

async function checkAvailability() {
    const date = document.getElementById('dateInput').value;
    
    if (!date) {
        showError('error', 'Por favor seleccione una fecha');
        return;
    }

    try {
        const slots = await fetchAPI(`/api/rooms/${currentRoomId}/availability?date=${date}`);
        displayAvailability(slots);
    } catch (error) {
        showError('error', 'Error al verificar disponibilidad: ' + error.message);
    }
}

function displayAvailability(slots) {
    const availabilityDiv = document.getElementById('availabilityDisplay');
    
    if (slots.length === 0) {
        availabilityDiv.innerHTML = '<p style="text-align: center;">No hay información de disponibilidad</p>';
        return;
    }

    availabilityDiv.innerHTML = slots.map(slot => {
        const startTime = new Date(slot.start).toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit'
        });
        const endTime = new Date(slot.end).toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit'
        });
        
        return `
            <div class="availability-slot ${slot.type}">
                <span class="slot-time">${startTime} - ${endTime}</span>
                <span class="slot-status ${slot.type}">${slot.type === 'free' ? 'Libre' : 'Ocupado'}</span>
            </div>
        `;
    }).join('');
}

async function createReservation(e) {
    e.preventDefault();
    hideError('reservationError');

    const startTime = document.getElementById('startTime').value;
    const endTime = document.getElementById('endTime').value;

    if (!startTime || !endTime) {
        showError('reservationError', 'Por favor complete todos los campos');
        return;
    }

    // Convert to ISO-8601 UTC - treat input as UTC time, not local time
    const start = startTime + ':00.000Z';
    const end = endTime + ':00.000Z';

    try {
        const reservation = await fetchAPI('/api/reservations', {
            method: 'POST',
            body: JSON.stringify({
                roomId: parseInt(currentRoomId),
                start,
                end
            })
        });

        alert('Reserva creada exitosamente');
        window.location.href = '/my-reservations.html';
    } catch (error) {
        showError('reservationError', error.message);
    }
}
