// My reservations page

document.addEventListener('DOMContentLoaded', async () => {
    await loadMyReservations();
});

async function loadMyReservations() {
    try {
        const reservations = await fetchAPI('/api/my/reservations');
        displayReservations(reservations);
    } catch (error) {
        showError('error', 'Error al cargar reservas: ' + error.message);
    }
}

function displayReservations(reservations) {
    const reservationsList = document.getElementById('reservationsList');
    
    if (reservations.length === 0) {
        reservationsList.innerHTML = '<div class="section"><p style="text-align: center;">No tienes reservas</p></div>';
        return;
    }

    // Sort by start time descending
    reservations.sort((a, b) => new Date(b.start) - new Date(a.start));

    reservationsList.innerHTML = `
        <div class="reservations-table">
            ${reservations.map(reservation => `
                <div class="reservation-item">
                    <div class="reservation-info">
                        <h3>Sala ID: ${reservation.roomId}</h3>
                        <p><strong>Inicio:</strong> ${formatDateTime(reservation.start)}</p>
                        <p><strong>Fin:</strong> ${formatDateTime(reservation.end)}</p>
                        <p><strong>Creada:</strong> ${formatDateTime(reservation.createdAt)}</p>
                        <span class="status-badge ${reservation.status.toLowerCase()}">${getStatusLabel(reservation.status)}</span>
                    </div>
                    <div>
                        ${reservation.status !== 'CANCELLED' && canCancel(reservation.start) ? 
                            `<button class="btn btn-danger" onclick="cancelReservation(${reservation.id})">Cancelar</button>` :
                            ''}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function getStatusLabel(status) {
    const labels = {
        'PENDING': 'Pendiente',
        'CONFIRMED': 'Confirmada',
        'CANCELLED': 'Cancelada'
    };
    return labels[status] || status;
}

function canCancel(startTime) {
    const start = new Date(startTime);
    const now = new Date();
    const minutesUntilStart = (start - now) / (1000 * 60);
    return minutesUntilStart > 30;
}

async function cancelReservation(id) {
    if (!confirm('¿Está seguro de que desea cancelar esta reserva?')) {
        return;
    }

    try {
        await fetchAPI(`/api/reservations/${id}/cancel`, {
            method: 'PATCH'
        });
        alert('Reserva cancelada exitosamente');
        await loadMyReservations();
    } catch (error) {
        showError('error', 'Error al cancelar reserva: ' + error.message);
    }
}
