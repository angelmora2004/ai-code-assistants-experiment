document.addEventListener('DOMContentLoaded', () => {
    updateNavigation();
    // ... cualquier otra inicialización global que necesites
});

function updateNavigation() {
    const navLinks = document.getElementById('nav-links');
    if (!navLinks) return;

    const user = window.getUserInfo();
    const loggedIn = window.isAuthenticated();

    let navHTML = '';

    if (loggedIn) {
        navHTML += `<li><a href="/my-reservations.html">Mis Reservas</a></li>`;
        if (window.isAdmin()) {
            navHTML += `<li><a href="/admin/rooms.html">Admin Salas</a></li>`;
        }
        navHTML += `<li><span class="nav-user">Hola, ${user.name}</span></li>`;
        navHTML += `<li><a href="#" id="logout-link">Cerrar Sesión</a></li>`;
    } else {
        navHTML += `<li><a href="/login.html">Iniciar Sesión</a></li>`;
        navHTML += `<li><a href="/register.html">Registrarse</a></li>`;
    }

    navLinks.innerHTML = navHTML;

    if (loggedIn) {
        const logoutLink = document.getElementById('logout-link');
        if (logoutLink) {
            logoutLink.addEventListener('click', (e) => {
                e.preventDefault();
                window.logout();
            });
        }
    }
}

// Añade un estilo simple para el saludo del usuario
const style = document.createElement('style');
style.innerHTML = `
    .nav-user {
        color: #333;
        font-weight: bold;
        cursor: default;
    }
`;
document.head.appendChild(style);

// Cargar salas si estamos en la página principal
const roomsContainer = document.getElementById('rooms-container');
if (roomsContainer) {
    fetchRooms();
}

async function fetchRooms() {
    const roomsContainer = document.getElementById('rooms-container');
    try {
        const response = await fetch('/api/rooms');
        if (!response.ok) {
            throw new Error('Error al cargar las salas.');
        }
        const rooms = await response.json();

        if (rooms.length === 0) {
            roomsContainer.innerHTML = '<p>No hay salas disponibles en este momento.</p>';
            return;
        }

        roomsContainer.innerHTML = ''; // Limpiar el mensaje de "Cargando..."
        rooms.forEach(room => {
            const roomCard = document.createElement('div');
            roomCard.className = 'room-card';
            roomCard.innerHTML = `
                <div class="room-card-content">
                    <h3>${room.name}</h3>
                    <p><strong>Capacidad:</strong> ${room.capacity} personas</p>
                    <p><strong>Recursos:</strong> ${room.resources.join(', ') || 'Ninguno'}</p>
                </div>
                <a href="/room-detail.html?id=${room.id}">Ver detalles y reservar</a>
            `;
            roomsContainer.appendChild(roomCard);
        });

    } catch (error) {
        roomsContainer.innerHTML = `<p style="color: red;">${error.message}</p>`;
    }
}
