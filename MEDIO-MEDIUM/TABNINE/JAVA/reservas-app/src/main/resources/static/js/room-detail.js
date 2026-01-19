
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const roomId = params.get('id');
    const token = localStorage.getItem('jwtToken');

    if (!roomId) {
        document.getElementById('room-detail-container').innerHTML = '<p style="color: red;">No se ha especificado un ID de sala.</p>';
        return;
    }

    fetchRoomDetails(roomId);

    const bookingFormContainer = document.getElementById('booking-form-container');
    if (!token) {
        bookingFormContainer.innerHTML = '<p>Debes <a href="/login.html">iniciar sesión</a> para poder reservar.</p>';
    } else {
        const bookingForm = document.getElementById('booking-form');
        bookingForm.addEventListener('submit', (e) => handleBooking(e, roomId, token));
    }
});

async function fetchRoomDetails(roomId) {
    const roomDetailContainer = document.getElementById('room-detail-container');
    try {
        const response = await fetch(`/api/rooms/${roomId}`);
        if (!response.ok) {
            throw new Error('La sala no fue encontrada.');
        }
        const room = await response.json();

        roomDetailContainer.innerHTML = `
            <h1>${room.name}</h1>
            <p><strong>Capacidad:</strong> ${room.capacity} personas</p>
            <p><strong>Recursos:</strong> ${room.resources.join(', ') || 'Ninguno'}</p>
        `;

    } catch (error) {
        roomDetailContainer.innerHTML = `<p style="color: red;">${error.message}</p>`;
    }
}

async function handleBooking(event, roomId, token) {
    event.preventDefault();
    const messageContainer = document.getElementById('message-container');
    messageContainer.innerHTML = ''; // Limpiar mensajes previos

    const startTime = document.getElementById('startTime').value;
    const endTime = document.getElementById('endTime').value;

    // Validación simple
    if (!startTime || !endTime) {
        displayMessage('Por favor, selecciona fecha y hora de inicio y fin.', 'error');
        return;
    }
    if (new Date(startTime) >= new Date(endTime)) {
        displayMessage('La fecha de fin debe ser posterior a la fecha de inicio.', 'error');
        return;
    }

    try {
        const response = await fetch('/api/reservations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                roomId: parseInt(roomId),
                startTime: new Date(startTime).toISOString(),
                endTime: new Date(endTime).toISOString()
            })
        });

        if (response.ok) {
            displayMessage('¡Reserva creada con éxito! Serás redirigido a "Mis Reservas".', 'success');
            setTimeout(() => {
                window.location.href = '/my-reservations.html';
            }, 3000);
        } else {
            const errorData = await response.json();
            throw new Error(errorData.message || 'No se pudo crear la reserva.');
        }

    } catch (error) {
        displayMessage(error.message, 'error');
    }
}

function displayMessage(message, type) {
    const messageContainer = document.getElementById('message-container');
    messageContainer.innerHTML = `<p class="${type}-message">${message}</p>`;
}
