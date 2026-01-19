// API Helper Functions

const API_BASE_URL = '/api';

function checkAuth() {
    const token = localStorage.getItem('token');
    const userSection = document.getElementById('userSection');
    const authSection = document.getElementById('authSection');
    
    if (token && userSection && authSection) {
        authSection.style.display = 'none';
        userSection.style.display = 'block';
    } else if (authSection && userSection) {
        authSection.style.display = 'block';
        userSection.style.display = 'none';
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    window.location.href = 'index.html';
}

function getHeaders() {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json'
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
}

async function apiCall(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: getHeaders()
    };
    
    if (body) {
        options.body = JSON.stringify(body);
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        
        if (response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = 'login.html';
            return null;
        }
        
        return response;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Common utility functions
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('es-ES');
}

function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString('es-ES');
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}
