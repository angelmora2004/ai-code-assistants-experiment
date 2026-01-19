// Auth utilities
function checkAuth() {
    if (!authApi.isAuthenticated()) {
        window.location.href = '/login';
        return false;
    }
    return true;
}

function checkAdminAuth() {
    if (!authApi.isAuthenticated()) {
        window.location.href = '/login';
        return false;
    }
    
    const user = authApi.getUser();
    if (user.role !== 'ADMIN') {
        alert('Acceso denegado. Se requiere rol de administrador.');
        window.location.href = '/';
        return false;
    }
    
    return true;
}

function updateNavUser() {
    const navUser = document.getElementById('nav-user');
    if (!navUser) return;

    if (authApi.isAuthenticated()) {
        const user = authApi.getUser();
        navUser.innerHTML = `
            <span>Hola, ${user.name}</span>
            <button class="btn btn-secondary" onclick="authApi.logout()">Salir</button>
        `;

        // Show admin link if user is admin
        const adminLink = document.getElementById('admin-link');
        if (adminLink && user.role === 'ADMIN') {
            adminLink.style.display = 'inline-block';
        }
    } else {
        navUser.innerHTML = `
            <a href="/login" class="btn btn-primary">Iniciar Sesión</a>
        `;
    }
}

// Format date to ISO-8601 UTC
function formatDate(date) {
    return new Date(date).toISOString();
}

function formatDateDisplay(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
        timeZoneName: 'short'
    });
}

// Format price
function formatPrice(price) {
    return `$${parseFloat(price).toFixed(2)}`;
}

// Show error
function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.style.display = 'block';
        setTimeout(() => {
            element.style.display = 'none';
        }, 5000);
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    updateNavUser();
});
