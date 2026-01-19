
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('jwtToken');
    if (!token) {
        // Si no hay token, redirigir al login
        window.location.href = '/login.html';
        return;
    }

    fetchMyReservations(token);
});

async function fetchMyReservations(token) {
    const reservationsList = document.getElementById('reservations-list');
    
    try {
        const response = await fetch('/api/reservations/my-reservations', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401 || response.status === 403) {
            // Token inválido o expirado
            localStorage.removeItem('jwtToken');
            window.location.href = '/login.html';
            return;
        }

        if (!response.ok) {
            throw new Error('Error al cargar las reservas.');
        }

        const reservations = await response.json();

        if (reservations.length === 0) {
            reservationsList.innerHTML = '<p>No tienes ninguna reserva todavía.</p>';
            return;
        }

        reservationsList.innerHTML = ''; // Limpiar el mensaje de "Cargando..."
        
        const ul = document.createElement('ul');
        ul.className = 'reservations-ul';

        reservations.forEach(reservation => {
            const li = document.createElement('li');
            li.className = 'reservation-item';
            
            // Formatear las fechas para una mejor lectura
            const startTime = new Date(reservation.startTime).toLocaleString('es-ES');
            const endTime = new Date(reservation.endTime).toLocaleString('es-ES');

            li.innerHTML = `
                <p><strong>Sala:</strong> ${reservation.roomName}</p>
                <p><strong>Desde:</strong> ${startTime}</p>
                <p><strong>Hasta:</strong> ${endTime}</p>
            `;
            ul.appendChild(li);
        });
        reservationsList.appendChild(ul);

    } catch (error) {
        reservationsList.innerHTML = `<p style="color: red;">${error.message}</p>`;
    }
}
