document.addEventListener('DOMContentLoaded', () => {
    const eventsContainer = document.getElementById('events-container');

    // Función para formatear la fecha
    const formatDate = (dateString) => {
        const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return new Date(dateString).toLocaleDateString('es-ES', options);
    };

    // Llamar a la API para obtener los eventos
    fetch('/api/events')
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(events => {
            if (events.length === 0) {
                eventsContainer.innerHTML = '<p>No hay eventos disponibles en este momento.</p>';
                return;
            }

            events.forEach(event => {
                const eventCard = document.createElement('a');
                eventCard.href = `/event.html?id=${event.id}`; // Enlazará a la página de detalle del evento
                eventCard.className = 'event-card';

                eventCard.innerHTML = `
                    <div class="event-card-content">
                        <h2>${event.name}</h2>
                        <p><strong>Lugar:</strong> ${event.location}</p>
                        <p><strong>Fecha:</strong> ${formatDate(event.date)}</p>
                    </div>
                `;
                eventsContainer.appendChild(eventCard);
            });
        })
        .catch(error => {
            console.error('Error fetching events:', error);
            eventsContainer.innerHTML = '<p>Error al cargar los eventos. Por favor, intente de nuevo más tarde.</p>';
        });
});