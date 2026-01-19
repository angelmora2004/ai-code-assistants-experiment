async function loadEvents() {
    const container = document.getElementById('events-container');
    
    try {
        const events = await eventsApi.getEvents();
        
        if (events.length === 0) {
            container.innerHTML = '<p class="loading">No hay eventos disponibles</p>';
            return;
        }
        
        container.innerHTML = events.map(event => `
            <div class="event-card" onclick="window.location.href='/event.html?id=${event.id}'">
                <h3>${event.name}</h3>
                <p><strong>Lugar:</strong> ${event.venue_name}</p>
                <p><strong>Fecha:</strong> ${formatDateDisplay(event.start_at)}</p>
                <span class="event-status status-${event.status.toLowerCase().replace('_', '-')}">
                    ${event.status.replace('_', ' ')}
                </span>
                <p><strong>Asientos disponibles:</strong> ${event.available_seats} / ${event.total_seats}</p>
            </div>
        `).join('');
    } catch (error) {
        container.innerHTML = `<p class="loading">Error cargando eventos: ${error.message}</p>`;
    }
}

loadEvents();
