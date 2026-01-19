// Rooms list page

let currentPage = 0;
const pageSize = 9;
let currentFilters = {};

document.addEventListener('DOMContentLoaded', async () => {
    await loadRooms();

    document.getElementById('filterBtn').addEventListener('click', applyFilters);
    document.getElementById('clearBtn').addEventListener('click', clearFilters);
});

async function loadRooms(page = 0) {
    try {
        const params = new URLSearchParams({
            page: page,
            size: pageSize,
            ...currentFilters
        });

        const data = await fetchAPI(`/api/rooms?${params}`);
        displayRooms(data.rooms);
        displayPagination(data.page, data.size, data.total);
    } catch (error) {
        showError('error', 'Error al cargar las salas: ' + error.message);
    }
}

function displayRooms(rooms) {
    const roomsList = document.getElementById('roomsList');
    
    if (rooms.length === 0) {
        roomsList.innerHTML = '<p style="text-align: center; color: white;">No se encontraron salas</p>';
        return;
    }

    roomsList.innerHTML = rooms.map(room => `
        <div class="room-card">
            <h3>${room.name}</h3>
            <p><strong>Capacidad:</strong> ${room.capacity} personas</p>
            <div class="room-resources">
                ${room.resources.map(r => `<span class="resource-tag">${r}</span>`).join('')}
            </div>
            <a href="/room-detail.html?id=${room.id}" class="btn btn-primary" style="margin-top: 10px; display: inline-block;">Ver Detalle</a>
        </div>
    `).join('');
}

function displayPagination(page, size, total) {
    const totalPages = Math.ceil(total / size);
    const pagination = document.getElementById('pagination');

    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }

    let html = `
        <button onclick="loadRooms(${page - 1})" ${page === 0 ? 'disabled' : ''}>Anterior</button>
        <span style="color: white; font-weight: 600;">Página ${page + 1} de ${totalPages}</span>
        <button onclick="loadRooms(${page + 1})" ${page >= totalPages - 1 ? 'disabled' : ''}>Siguiente</button>
    `;

    pagination.innerHTML = html;
}

function applyFilters() {
    const search = document.getElementById('searchInput').value.trim();
    const minCapacity = document.getElementById('minCapacityInput').value;
    const resource = document.getElementById('resourceInput').value.trim();

    currentFilters = {};
    if (search) currentFilters.search = search;
    if (minCapacity) currentFilters.minCapacity = minCapacity;
    if (resource) currentFilters.resource = resource;

    currentPage = 0;
    loadRooms(0);
}

function clearFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('minCapacityInput').value = '';
    document.getElementById('resourceInput').value = '';
    currentFilters = {};
    currentPage = 0;
    loadRooms(0);
}
