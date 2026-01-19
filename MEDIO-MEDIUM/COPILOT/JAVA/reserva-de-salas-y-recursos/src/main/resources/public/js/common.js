// Common utility functions

function showError(elementId, message) {
    const errorDiv = document.getElementById(elementId);
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.add('show');
        setTimeout(() => {
            errorDiv.classList.remove('show');
        }, 5000);
    }
}

function hideError(elementId) {
    const errorDiv = document.getElementById(elementId);
    if (errorDiv) {
        errorDiv.classList.remove('show');
    }
}

function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
}

async function fetchAPI(url, options = {}) {
    const token = getCookie('token');
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
    };

    if (token) {
        defaultOptions.headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...defaultOptions, ...options });
    
    if (response.status === 401) {
        window.location.href = '/login.html';
        return;
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }
        return data;
    } else if (response.status === 204) {
        return null;
    }

    return response;
}

async function getCurrentUser() {
    try {
        return await fetchAPI('/api/me');
    } catch (error) {
        return null;
    }
}

async function logout() {
    try {
        await fetchAPI('/api/auth/logout', { method: 'POST' });
        document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        window.location.href = '/login.html';
    } catch (error) {
        console.error('Logout error:', error);
        window.location.href = '/login.html';
    }
}

function formatDateTime(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
}

// Setup navigation on protected pages
document.addEventListener('DOMContentLoaded', async () => {
    const navUser = document.getElementById('navUser');
    const logoutBtn = document.getElementById('logoutBtn');
    const adminLink = document.getElementById('adminLink');

    if (navUser && logoutBtn) {
        const user = await getCurrentUser();
        if (user) {
            navUser.textContent = user.name;
            if (user.role === 'ADMIN' && adminLink) {
                adminLink.style.display = 'block';
            }
        }

        logoutBtn.addEventListener('click', logout);
    }
});
