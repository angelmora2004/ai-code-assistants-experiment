// Authentication logic

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
});

async function handleLogin(e) {
    e.preventDefault();
    hideError('error');

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
        showError('error', 'Por favor complete todos los campos');
        return;
    }

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (!response.ok) {
            showError('error', data.error || 'Error al iniciar sesión');
            return;
        }

        // Cookie is already set by the server
        window.location.href = '/rooms.html';
    } catch (error) {
        showError('error', 'Error de conexión. Por favor intente nuevamente.');
        console.error('Login error:', error);
    }
}

async function handleRegister(e) {
    e.preventDefault();
    hideError('error');

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!name || !email || !password) {
        showError('error', 'Por favor complete todos los campos');
        return;
    }

    if (password.length < 6) {
        showError('error', 'La contraseña debe tener al menos 6 caracteres');
        return;
    }

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, email, password }),
        });

        const data = await response.json();

        if (!response.ok) {
            showError('error', data.error || 'Error al registrarse');
            return;
        }

        // Registration successful, redirect to login
        alert('Registro exitoso. Por favor inicie sesión.');
        window.location.href = '/login.html';
    } catch (error) {
        showError('error', 'Error de conexión. Por favor intente nuevamente.');
        console.error('Register error:', error);
    }
}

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
