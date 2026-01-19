checkAuth();

const urlParams = new URLSearchParams(window.location.search);
const queueId = urlParams.get('id');

async function loadQueue() {
    const statusContainer = document.getElementById('queue-status');
    const infoContainer = document.getElementById('queue-info');
    
    try {
        const status = await queueApi.getQueueStatus(queueId);
        
        statusContainer.style.display = 'none';
        infoContainer.style.display = 'block';
        
        document.getElementById('position-number').textContent = status.position;
        
        // Setup stream
        const eventSource = queueApi.createQueueStream(queueId);
        
        eventSource.addEventListener('QueueUpdate', (e) => {
            const data = JSON.parse(e.data);
            document.getElementById('position-number').textContent = data.position;
            
            if (data.admitted && data.queueToken) {
                document.getElementById('admitted-message').style.display = 'block';
                
                // Redirect to event with queue token
                const eventId = new URLSearchParams(window.location.search).get('eventId') || 
                               localStorage.getItem('queueEventId');
                
                setTimeout(() => {
                    window.location.href = `/event.html?id=${eventId}&queueToken=${data.queueToken}`;
                }, 2000);
            }
        });
        
        eventSource.onerror = () => {
            showError('error-message', 'Error en la conexión con la cola');
        };
    } catch (error) {
        statusContainer.innerHTML = `<p class="loading">Error: ${error.message}</p>`;
    }
}

loadQueue();
