let currentVenues = [];
let currentEvents = [];
let editingEventId = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication first
    const token = localStorage.getItem('token');
    console.log('Admin page loaded. Token exists:', !!token);
    
    if (!checkAdminAuth()) {
        console.error('Admin auth check failed');
        return;
    }
    
    // Update navigation
    updateNavUser();
    
    // Setup tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(`${tab}-tab`).classList.add('active');
            
            if (tab === 'venues') {
                loadVenues();
            } else if (tab === 'events') {
                loadEvents();
            }
        });
    });
    
    // Setup venue form
    document.getElementById('new-venue-btn').addEventListener('click', () => {
        document.getElementById('venue-form-title').textContent = 'Crear Recinto';
        document.getElementById('create-venue-form').reset();
        document.getElementById('venue-form').style.display = 'block';
    });
    
    // Setup event form
    document.getElementById('new-event-btn').addEventListener('click', async () => {
        editingEventId = null;
        document.getElementById('event-form-title').textContent = 'Crear Evento';
        const submitBtn = document.getElementById('event-submit-btn');
        if (submitBtn) submitBtn.textContent = 'Crear';
        document.getElementById('create-event-form').reset();
        
        // Load venues for select
        if (currentVenues.length === 0) {
            currentVenues = await adminApi.getVenues();
        }
        
        const venueSelect = document.getElementById('event-venue');
        venueSelect.innerHTML = currentVenues.map(v => 
            `<option value="${v.id}">${v.name}</option>`
        ).join('');
        
        document.getElementById('event-form').style.display = 'block';
    });
    
    // Setup close buttons
    document.querySelectorAll('.close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').style.display = 'none';
            editingEventId = null;
        });
    });
    
    // Setup venue form submit
    document.getElementById('create-venue-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('venue-name').value;
        const layoutStr = document.getElementById('venue-layout').value;
        
        try {
            const layout = JSON.parse(layoutStr);
            await adminApi.createVenue(name, layout);
            
            document.getElementById('venue-form').style.display = 'none';
            document.getElementById('create-venue-form').reset();
            
            loadVenues();
        } catch (error) {
            showError('error-message', error.message);
        }
    });
    
    // Setup event form submit
    document.getElementById('create-event-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('event-name').value;
        const venueId = parseInt(document.getElementById('event-venue').value);
        const startAt = document.getElementById('event-start').value;
        const highDemand = document.getElementById('event-high-demand').checked;
        const pricingStr = document.getElementById('event-pricing').value;
        
        try {
            const pricingTiers = JSON.parse(pricingStr);
            
            // Convert local datetime to UTC ISO-8601
            const startAtUTC = new Date(startAt).toISOString();
            
            if (editingEventId) {
                // Update existing event (only allowed fields)
                await adminApi.updateEvent(editingEventId, {
                    name,
                    start_at: startAtUTC,
                    high_demand: highDemand,
                    pricingTiers
                });
            } else {
                // Create new event
                await adminApi.createEvent(venueId, name, startAtUTC, highDemand, pricingTiers);
            }
            
            document.getElementById('event-form').style.display = 'none';
            document.getElementById('create-event-form').reset();
            editingEventId = null;
            
            loadEvents();
        } catch (error) {
            showError('error-message', error.message);
        }
    });
    
    // Load initial tab - wait a bit to ensure everything is ready
    setTimeout(() => {
        const token = localStorage.getItem('token');
        console.log('About to load venues, token exists:', !!token);
        if (token) {
            loadVenues();
        } else {
            console.error('Token not available when trying to load venues');
            const list = document.getElementById('venues-list');
            if (list) {
                list.innerHTML = '<p class="loading">Error: No hay token de autenticación. Por favor, recarga la página.</p>';
            }
        }
    }, 100);
});

// VENUES
async function loadVenues() {
    const list = document.getElementById('venues-list');
    
    // Verify token is available before making request
    const token = localStorage.getItem('token');
    if (!token) {
        list.innerHTML = '<p class="loading">Error: No hay token de autenticación. Por favor, inicia sesión nuevamente.</p>';
        console.error('No token found in localStorage');
        return;
    }
    
    try {
        console.log('About to call adminApi.getVenues(), token exists:', !!localStorage.getItem('token'));
        currentVenues = await adminApi.getVenues();
        console.log('Successfully loaded venues:', currentVenues.length);
        
        if (currentVenues.length === 0) {
            list.innerHTML = '<p class="loading">No hay recintos creados</p>';
            return;
        }
        
        list.innerHTML = currentVenues.map(venue => `
            <div class="admin-item">
                <div class="admin-item-header">
                    <div>
                        <h3>${venue.name}</h3>
                        <p>Total de asientos: ${venue.total_seats}</p>
                        <p>Creado: ${formatDateDisplay(venue.created_at)}</p>
                    </div>
                    <div class="admin-item-actions">
                        <button class="btn btn-danger" onclick="deleteVenue(${venue.id})">Eliminar</button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        list.innerHTML = `<p class="loading">Error: ${error.message}</p>`;
    }
}


async function deleteVenue(id) {
    if (!confirm('¿Eliminar este recinto? Esto eliminará todos sus eventos asociados.')) {
        return;
    }
    
    try {
        await adminApi.deleteVenue(id);
        loadVenues();
    } catch (error) {
        showError('error-message', error.message);
    }
}

// EVENTS
async function loadEvents() {
    const list = document.getElementById('events-list');
    
    // Verify token is available before making request
    const token = localStorage.getItem('token');
    if (!token) {
        list.innerHTML = '<p class="loading">Error: No hay token de autenticación. Por favor, inicia sesión nuevamente.</p>';
        console.error('No token found in localStorage');
        return;
    }
    
    try {
        currentEvents = await eventsApi.getEvents();
        
        if (currentEvents.length === 0) {
            list.innerHTML = '<p class="loading">No hay eventos creados</p>';
            return;
        }
        
        list.innerHTML = currentEvents.map(event => `
            <div class="admin-item">
                <div class="admin-item-header">
                    <div>
                        <h3>${event.name}</h3>
                        <p><strong>Recinto:</strong> ${event.venue_name}</p>
                        <p><strong>Fecha:</strong> ${formatDateDisplay(event.start_at)}</p>
                        <p><strong>Estado:</strong> ${event.status}</p>
                        <p><strong>Alta demanda:</strong> ${event.high_demand ? 'Sí' : 'No'}</p>
                        <p><strong>Disponibles:</strong> ${event.available_seats} / ${event.total_seats}</p>
                    </div>
                    <div class="admin-item-actions">
                        <button class="btn btn-primary" onclick="editEvent(${event.id})">Editar</button>
                        ${event.status === 'EN_VENTA' ? `
                            <button class="btn btn-secondary" onclick="markSoldOut(${event.id})">Marcar Agotado</button>
                        ` : ''}
                        <button class="btn btn-danger" onclick="deleteEvent(${event.id})">Eliminar</button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        list.innerHTML = `<p class="loading">Error: ${error.message}</p>`;
    }
}

async function editEvent(id) {
    const event = currentEvents.find(e => e.id === id);
    if (!event) {
        showError('error-message', 'Evento no encontrado');
        return;
    }
    
    editingEventId = id;
    document.getElementById('event-form-title').textContent = 'Editar Evento';
    const submitBtn = document.getElementById('event-submit-btn');
    if (submitBtn) submitBtn.textContent = 'Guardar Cambios';
    
    // Load venues if needed
    if (currentVenues.length === 0) {
        currentVenues = await adminApi.getVenues();
    }
    
    const venueSelect = document.getElementById('event-venue');
    venueSelect.innerHTML = currentVenues.map(v => 
        `<option value="${v.id}" ${v.id === event.venue_id ? 'selected' : ''}>${v.name}</option>`
    ).join('');
    
    // Fill form with event data
    document.getElementById('event-name').value = event.name;
    
    // Convert UTC date to local datetime-local format
    const startDate = new Date(event.start_at);
    const localDate = new Date(startDate.getTime() - startDate.getTimezoneOffset() * 60000);
    document.getElementById('event-start').value = localDate.toISOString().slice(0, 16);
    
    document.getElementById('event-high-demand').checked = event.high_demand;
    
    // Get pricing tiers from event details
    try {
        const eventDetails = await eventsApi.getEvent(id);
        if (eventDetails.pricing && eventDetails.pricing.length > 0) {
            document.getElementById('event-pricing').value = JSON.stringify(eventDetails.pricing, null, 2);
        }
    } catch (error) {
        console.error('Error loading event details:', error);
    }
    
    document.getElementById('event-form').style.display = 'block';
}


async function markSoldOut(id) {
    if (!confirm('¿Marcar este evento como agotado?')) {
        return;
    }
    
    try {
        await adminApi.updateEvent(id, { status: 'AGOTADO' });
        loadEvents();
    } catch (error) {
        showError('error-message', error.message);
    }
}

async function deleteEvent(id) {
    if (!confirm('¿Eliminar este evento?')) {
        return;
    }
    
    try {
        await adminApi.deleteEvent(id);
        loadEvents();
    } catch (error) {
        showError('error-message', error.message);
    }
}

