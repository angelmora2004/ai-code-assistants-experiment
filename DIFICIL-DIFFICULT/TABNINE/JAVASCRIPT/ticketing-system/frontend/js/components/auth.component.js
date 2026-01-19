class AuthComponent {
  constructor() {
    this.loginModal = document.getElementById("loginModal");
    this.registerModal = document.getElementById("registerModal");
    this.loginForm = document.getElementById("loginForm");
    this.registerForm = document.getElementById("registerForm");

    this.initializeEventListeners();
  }

  initializeEventListeners() {
    // Login button
    const loginBtn = document.getElementById("loginBtn");
    if (loginBtn) {
      loginBtn.addEventListener("click", () => this.showLoginModal());
    }

    // Register button
    const registerBtn = document.getElementById("registerBtn");
    if (registerBtn) {
      registerBtn.addEventListener("click", () => this.showRegisterModal());
    }

    // Logout button
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => app.handleLogout());
    }

    // Switch between modals
    const switchToRegister = document.getElementById("switchToRegister");
    if (switchToRegister) {
      switchToRegister.addEventListener("click", (e) => {
        e.preventDefault();
        this.hideLoginModal();
        this.showRegisterModal();
      });
    }

    const switchToLogin = document.getElementById("switchToLogin");
    if (switchToLogin) {
      switchToLogin.addEventListener("click", (e) => {
        e.preventDefault();
        this.hideRegisterModal();
        this.showLoginModal();
      });
    }

    // Close buttons
    document.querySelectorAll(".close").forEach((closeBtn) => {
      closeBtn.addEventListener("click", () => {
        const modalId = closeBtn.dataset.modal;
        this.hideModal(modalId);
      });
    });

    // Close on outside click
    window.addEventListener("click", (e) => {
      if (e.target === this.loginModal) {
        this.hideLoginModal();
      }
      if (e.target === this.registerModal) {
        this.hideRegisterModal();
      }
    });

    // Form submissions
    if (this.loginForm) {
      this.loginForm.addEventListener("submit", (e) => this.handleLogin(e));
    }

    if (this.registerForm) {
      this.registerForm.addEventListener("submit", (e) =>
        this.handleRegister(e)
      );
    }
  }

  showLoginModal() {
    this.loginModal.classList.add("active");
    this.clearLoginForm();
  }

  hideLoginModal() {
    this.loginModal.classList.remove("active");
    this.clearLoginForm();
  }

  showRegisterModal() {
    this.registerModal.classList.add("active");
    this.clearRegisterForm();
  }

  hideRegisterModal() {
    this.registerModal.classList.remove("active");
    this.clearRegisterForm();
  }

  hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove("active");
    }
  }

  async handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;
    const errorElement = document.getElementById("loginError");

    errorElement.textContent = "";

    try {
      await authService.login(email, password);
      this.hideLoginModal();
      app.handleAuthSuccess();
    } catch (error) {
      errorElement.textContent = error.message || "Error al iniciar sesión";
    }
  }

  async handleRegister(e) {
    e.preventDefault();

    const name = document.getElementById("registerName").value;
    const email = document.getElementById("registerEmail").value;
    const password = document.getElementById("registerPassword").value;
    const passwordConfirm = document.getElementById(
      "registerPasswordConfirm"
    ).value;
    const errorElement = document.getElementById("registerError");

    errorElement.textContent = "";

    // Validate passwords match
    if (password !== passwordConfirm) {
      errorElement.textContent = "Las contraseñas no coinciden";
      return;
    }

    // Validate password length
    if (password.length < 6) {
      errorElement.textContent =
        "La contraseña debe tener al menos 6 caracteres";
      return;
    }

    try {
      await authService.register(name, email, password);
      this.hideRegisterModal();
      app.handleAuthSuccess();
    } catch (error) {
      errorElement.textContent = error.message || "Error al registrarse";
    }
  }

  clearLoginForm() {
    if (this.loginForm) {
      this.loginForm.reset();
      document.getElementById("loginError").textContent = "";
    }
  }

  clearRegisterForm() {
    if (this.registerForm) {
      this.registerForm.reset();
      document.getElementById("registerError").textContent = "";
    }
  }
}
