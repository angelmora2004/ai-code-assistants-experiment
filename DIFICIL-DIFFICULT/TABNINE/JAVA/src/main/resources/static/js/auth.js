// auth.js - Gestión de autenticación

function toggleForm() {
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  loginForm.classList.toggle("active");
  registerForm.classList.toggle("active");

  // Limpiar errores
  document.getElementById("login-error").classList.remove("show");
  document.getElementById("register-error").classList.remove("show");
}

async function handleLogin(event) {
  event.preventDefault();

  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  const errorDiv = document.getElementById("login-error");

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    if (response.ok) {
      const data = await response.json();
      localStorage.setItem("token", data.token);

      // Obtener info del usuario para saber si es admin
      const userResponse = await fetch("/api/auth/me", {
        headers: {
          Authorization: "Bearer " + data.token,
        },
      });

      const user = await userResponse.json();
      localStorage.setItem("user", JSON.stringify(user));

      // Redirigir al dashboard
      if (user.role === "ADMIN") {
        window.location.href = "/admin.html";
      } else {
        window.location.href = "/index.html";
      }
    } else {
      // Manejar diferentes tipos de error
      let errorMessage = "Correo o contraseña incorrectos";
      
      try {
        const error = await response.json();
        errorMessage = error.message || errorMessage;
      } catch (e) {
        // Si no es JSON válido, usar mensaje por defecto
        if (response.status === 403) {
          errorMessage = "Correo o contraseña incorrectos";
        } else if (response.status === 400) {
          errorMessage = "Datos inválidos";
        } else {
          errorMessage = `Error ${response.status}: No se pudo autenticar`;
        }
      }
      
      errorDiv.textContent = errorMessage;
      errorDiv.classList.add("show");
    }
  } catch (error) {
    errorDiv.textContent =
      "Error al conectar con el servidor: " + error.message;
    errorDiv.classList.add("show");
  }
}

async function handleRegister(event) {
  event.preventDefault();

  const name = document.getElementById("register-name").value;
  const email = document.getElementById("register-email").value;
  const password = document.getElementById("register-password").value;
  const confirmPassword = document.getElementById("register-confirm").value;
  const errorDiv = document.getElementById("register-error");

  if (password !== confirmPassword) {
    errorDiv.textContent = "Las contraseñas no coinciden";
    errorDiv.classList.add("show");
    return;
  }

  if (password.length < 6) {
    errorDiv.textContent = "La contraseña debe tener al menos 6 caracteres";
    errorDiv.classList.add("show");
    return;
  }

  try {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });

    if (response.ok) {
      const data = await response.json();
      localStorage.setItem("token", data.token);
      localStorage.setItem(
        "user",
        JSON.stringify({ name, email, role: "USER" })
      );

      window.location.href = "/index.html";
    } else {
      const error = await response.json();
      errorDiv.textContent = error.message || "Error al registrarse";
      errorDiv.classList.add("show");
    }
  } catch (error) {
    errorDiv.textContent =
      "Error al conectar con el servidor: " + error.message;
    errorDiv.classList.add("show");
  }
}

// Verificar si ya está autenticado
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (token) {
    window.location.href = "/index.html";
  }
});
