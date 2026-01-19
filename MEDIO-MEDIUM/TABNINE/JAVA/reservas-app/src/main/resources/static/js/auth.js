
document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    const errorMessageDiv = document.getElementById('error-message');

    // Función para mostrar errores
    const displayError = (message) => {
        errorMessageDiv.textContent = message;
        errorMessageDiv.style.display = 'block';
    };

    // Lógica para el formulario de registro
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            console.log('Submit del formulario de registro');
            errorMessageDiv.style.display = 'none'; // Ocultar errores previos

            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            console.log('Datos:', { name, email, password });

            try {
                const response = await fetch('/auth/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ name, email, password }),
                });

                console.log('Response status:', response.status);

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || 'No se pudo completar el registro.');
                }

                // Redirigir a la página de login con un mensaje de éxito (opcional)
                window.location.href = '/login.html?registered=true';

            } catch (error) {
                console.error('Error en registro:', error);
                displayError(error.message);
            }
        });
    }

    // Lógica para el formulario de inicio de sesión
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            console.log('Submit del formulario de login');
            errorMessageDiv.style.display = 'none'; // Ocultar errores previos

            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            console.log('Datos:', { email, password });

            try {
                const response = await fetch('/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email, password }),
                });

                console.log('Response status:', response.status);

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || 'Credenciales incorrectas.');
                }

                const data = await response.json();
                const { token, user } = data;
                
                // Guardar token con el nombre consistente
                localStorage.setItem('jwtToken', token);
                // Guardar información del usuario
                localStorage.setItem('userInfo', JSON.stringify(user));
                
                console.log('Login exitoso. Usuario:', user);

                // Redirigir a la página principal
                window.location.href = '/';

            } catch (error) {
                console.error('Error en login:', error);
                displayError(error.message);
            }
        });
    }
});

// Módulo para gestionar la autenticación del usuario

// Guarda el token y la información del usuario en localStorage
function saveAuthData(token, user) {
    localStorage.setItem('jwtToken', token);
    localStorage.setItem('userInfo', JSON.stringify(user));
}

// Obtiene el token de autenticación
function getAuthToken() {
    return localStorage.getItem('jwtToken');
}

// Obtiene la información del usuario
function getUserInfo() {
    const userInfo = localStorage.getItem('userInfo');
    return userInfo ? JSON.parse(userInfo) : null;
}

// Limpia los datos de autenticación
function clearAuthData() {
    localStorage.removeItem('jwtToken');
    localStorage.removeItem('userInfo');
}

// Comprueba si el usuario está autenticado
function isAuthenticated() {
    return !!getAuthToken();
}

// Comprueba si el usuario es administrador
function isAdmin() {
    const user = getUserInfo();
    console.log('Verificando admin. User:', user);
    return user && user.role === 'ADMIN';
}

// Cierra la sesión del usuario
function logout() {
    clearAuthData();
    window.location.href = '/login.html'; // Redirige a la página de login
}

// Exportar funciones como propiedades globales
window.isAuthenticated = isAuthenticated;
window.isAdmin = isAdmin;
window.logout = logout;
window.getUserInfo = getUserInfo;
window.getAuthToken = getAuthToken;
window.saveAuthData = saveAuthData;
window.clearAuthData = clearAuthData;
