// Authentication specific functions

// Validation functions
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePassword(password) {
    return password && password.length >= 6;
}

function validateName(name) {
    return name && name.trim().length >= 2;
}

// Form error handling
function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const errorDiv = field.parentNode.querySelector('.form-error');
    
    field.classList.add('error');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.color = '#e74c3c';
        errorDiv.style.fontSize = '0.9rem';
        errorDiv.style.marginTop = '5px';
    }
}

function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId);
    const errorDiv = field.parentNode.querySelector('.form-error');
    
    field.classList.remove('error');
    if (errorDiv) {
        errorDiv.textContent = '';
    }
}

function clearAllErrors() {
    const errorDivs = document.querySelectorAll('.form-error');
    const errorFields = document.querySelectorAll('.form-control.error');
    
    errorDivs.forEach(div => div.textContent = '');
    errorFields.forEach(field => field.classList.remove('error'));
}

// Authentication functions
async function login(email, password) {
    try {
        const response = await API.login({ email, password });
        Utils.showAlert('Inicio de sesión exitoso', 'success');
        return response;
    } catch (error) {
        let errorMessage = 'Error en el inicio de sesión';
        
        if (error.message.includes('401') || error.message.includes('Unauthorized')) {
            errorMessage = 'Credenciales incorrectas';
        } else if (error.message.includes('400')) {
            errorMessage = 'Datos inválidos';
        } else if (error.message.includes('500')) {
            errorMessage = 'Error del servidor, intenta más tarde';
        }
        
        Utils.showAlert(errorMessage, 'error');
        throw error;
    }
}

async function register(userData) {
    try {
        const response = await API.register(userData);
        Utils.showAlert('Registro exitoso. Ahora puedes iniciar sesión.', 'success');
        return response;
    } catch (error) {
        let errorMessage = 'Error en el registro';
        
        if (error.message.includes('409') || error.message.includes('Conflict')) {
            errorMessage = 'El correo electrónico ya está registrado';
        } else if (error.message.includes('400')) {
            errorMessage = 'Datos inválidos';
        } else if (error.message.includes('500')) {
            errorMessage = 'Error del servidor, intenta más tarde';
        }
        
        Utils.showAlert(errorMessage, 'error');
        throw error;
    }
}