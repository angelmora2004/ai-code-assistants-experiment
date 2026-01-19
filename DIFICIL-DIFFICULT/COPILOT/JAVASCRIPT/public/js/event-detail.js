checkAuth();

const urlParams = new URLSearchParams(window.location.search);
const eventId = urlParams.get('id');
let currentEvent = null;
let selectedSeats = new Set();
let seatPrices = {};
let holdId = null;
let holdExpiry = null;
let timerInterval = null;
let queueToken = urlParams.get('queueToken');

async function loadEvent() {
    const container = document.getElementById('event-details');
    
    try {
        currentEvent = await eventsApi.getEvent(eventId);
        
        container.innerHTML = `
            <h2>${currentEvent.name}</h2>
            <p><strong>Lugar:</strong> ${currentEvent.venue_name}</p>
            <p><strong>Fecha:</strong> ${formatDateDisplay(currentEvent.start_at)}</p>
            <p><strong>Estado:</strong> <span class="event-status status-${currentEvent.status.toLowerCase().replace('_', '-')}">${currentEvent.status.replace('_', ' ')}</span></p>
            <p><strong>Disponibles:</strong> ${currentEvent.seatStats.available_seats} / ${currentEvent.seatStats.total_seats}</p>
        `;

        // Check if high demand
        if (currentEvent.high_demand && !queueToken) {
            document.getElementById('queue-notice').style.display = 'block';
            document.getElementById('enter-queue-btn').addEventListener('click', async () => {
                try {
                    const result = await queueApi.enterQueue(eventId);
                    window.location.href = `/queue.html?id=${result.queueId}`;
                } catch (error) {
                    showError('error-message', error.message);
                }
            });
        } else {
            await loadSeats();
            document.getElementById('seat-selection').style.display = 'block';
            setupEventStream();
        }
    } catch (error) {
        container.innerHTML = `<p class="loading">Error: ${error.message}</p>`;
    }
}

async function loadSeats() {
    const mapContainer = document.getElementById('seat-map');
    
    try {
        const seats = await eventsApi.getEventSeats(eventId);
        
        // Group by section
        const sections = {};
        seats.forEach(seat => {
            if (!sections[seat.section]) {
                sections[seat.section] = {};
            }
            if (!sections[seat.section][seat.row_number]) {
                sections[seat.section][seat.row_number] = [];
            }
            sections[seat.section][seat.row_number].push(seat);
            seatPrices[seat.id] = seat.price;
        });

        // Render seat map
        mapContainer.innerHTML = Object.entries(sections).map(([sectionName, rows]) => `
            <div class="section">
                <h4>${sectionName} - ${formatPrice(seats.find(s => s.section === sectionName).price)}</h4>
                ${Object.entries(rows).map(([rowNum, rowSeats]) => `
                    <div class="row">
                        <span class="row-label">${rowNum}</span>
                        ${rowSeats.sort((a, b) => parseInt(a.seat_number) - parseInt(b.seat_number))
                            .map(seat => `
                            <div class="seat ${seat.status.toLowerCase()}" 
                                 data-seat-id="${seat.id}"
                                 data-section="${seat.section}"
                                 data-row="${seat.row_number}"
                                 data-seat="${seat.seat_number}"
                                 data-price="${seat.price}"
                                 onclick="toggleSeat(${seat.id}, '${seat.status}')">
                                ${seat.seat_number}
                            </div>
                        `).join('')}
                    </div>
                `).join('')}
            </div>
        `).join('');
    } catch (error) {
        mapContainer.innerHTML = `<p class="loading">Error cargando asientos: ${error.message}</p>`;
    }
}

function toggleSeat(seatId, status) {
    if (status !== 'AVAILABLE' && !selectedSeats.has(seatId)) {
        return; // Can't select non-available seats
    }

    if (selectedSeats.has(seatId)) {
        selectedSeats.delete(seatId);
        document.querySelector(`[data-seat-id="${seatId}"]`).classList.remove('selected');
    } else {
        if (selectedSeats.size >= 6) {
            showError('error-message', 'Máximo 6 asientos por compra');
            return;
        }
        selectedSeats.add(seatId);
        document.querySelector(`[data-seat-id="${seatId}"]`).classList.add('selected');
    }

    updateSelectedDisplay();
}

function updateSelectedDisplay() {
    document.getElementById('selected-count').textContent = selectedSeats.size;
    
    const list = document.getElementById('selected-list');
    list.innerHTML = Array.from(selectedSeats).map(seatId => {
        const seat = document.querySelector(`[data-seat-id="${seatId}"]`);
        return `${seat.dataset.section} ${seat.dataset.row}-${seat.dataset.seat}`;
    }).join(', ');

    const total = Array.from(selectedSeats).reduce((sum, seatId) => {
        return sum + parseFloat(seatPrices[seatId] || 0);
    }, 0);
    
    document.getElementById('total-price').textContent = `Total: ${formatPrice(total)}`;
    
    document.getElementById('reserve-btn').disabled = selectedSeats.size === 0;
}

document.getElementById('reserve-btn').addEventListener('click', async () => {
    try {
        const result = await eventsApi.createHold(eventId, Array.from(selectedSeats), queueToken);
        holdId = result.holdId;
        holdExpiry = new Date(result.expiresAt);
        
        // Start countdown timer
        startTimer();
        
        // Show checkout
        if (confirm('Asientos reservados. ¿Proceder al pago?')) {
            await createOrder();
        }
    } catch (error) {
        showError('error-message', error.message);
        // Reload seats if there was a conflict
        if (error.message.includes('no longer available')) {
            await loadSeats();
            selectedSeats.clear();
            updateSelectedDisplay();
        }
    }
});

async function createOrder() {
    try {
        const order = await ordersApi.createOrder(holdId);
        window.location.href = `/order.html?id=${order.id}`;
    } catch (error) {
        showError('error-message', error.message);
    }
}

function startTimer() {
    const timerEl = document.getElementById('ttl-timer');
    timerEl.style.display = 'block';
    
    timerInterval = setInterval(() => {
        const now = new Date();
        const remaining = holdExpiry - now;
        
        if (remaining <= 0) {
            clearInterval(timerInterval);
            timerEl.innerHTML = '<strong>Reserva expirada</strong>';
            setTimeout(() => {
                location.reload();
            }, 2000);
            return;
        }
        
        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        timerEl.innerHTML = `<strong>Tiempo restante:</strong> ${minutes}:${seconds.toString().padStart(2, '0')}`;
    }, 1000);
}

function setupEventStream() {
    const eventSource = eventsApi.createEventStream(eventId);
    
    eventSource.addEventListener('SeatHeld', (e) => {
        const data = JSON.parse(e.data);
        updateSeatStatus(data.seatId, 'held');
    });
    
    eventSource.addEventListener('SeatReleased', (e) => {
        const data = JSON.parse(e.data);
        updateSeatStatus(data.seatId, 'available');
    });
    
    eventSource.addEventListener('SeatSold', (e) => {
        const data = JSON.parse(e.data);
        updateSeatStatus(data.seatId, 'sold');
    });
    
    eventSource.addEventListener('EventSoldOut', () => {
        showError('error-message', 'Evento agotado');
        setTimeout(() => location.reload(), 3000);
    });
}

function updateSeatStatus(seatId, status) {
    const seatEl = document.querySelector(`[data-seat-id="${seatId}"]`);
    if (seatEl) {
        seatEl.className = `seat ${status}`;
        seatEl.onclick = status === 'available' ? 
            () => toggleSeat(seatId, 'AVAILABLE') : 
            null;
    }
}

loadEvent();
