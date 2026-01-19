// Auth State Management
const Auth = {
  user: null,
  isAuthenticated: false,

  async init() {
    try {
      const data = await API.me();
      this.user = data.user;
      this.isAuthenticated = true;
      this.updateUI();
    } catch (error) {
      this.isAuthenticated = false;
      this.showAuth();
    }
  },

  async login(email, password) {
    try {
      const data = await API.login(email, password);
      this.user = data.user;
      this.isAuthenticated = true;
      this.updateUI();
      Router.navigate("/");
    } catch (error) {
      throw error;
    }
  },

  async register(name, email, password) {
    try {
      await API.register(name, email, password);
      // After registration, login automatically
      await this.login(email, password);
    } catch (error) {
      throw error;
    }
  },

  async logout() {
    try {
      await API.logout();
      this.user = null;
      this.isAuthenticated = false;
      this.showAuth();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  },

  showAuth() {
    document.getElementById("authContainer").style.display = "flex";
    document.getElementById("navbar").style.display = "none";
    document.getElementById("mainContent").style.display = "none";
  },

  updateUI() {
    if (this.isAuthenticated) {
      document.getElementById("authContainer").style.display = "none";
      document.getElementById("navbar").style.display = "block";
      document.getElementById("mainContent").style.display = "block";

      // Update user info in navbar
      document.querySelector(".nav-user").textContent = this.user.name;

      // Show/hide admin menu
      const adminLinks = document.querySelectorAll(".admin-only");
      adminLinks.forEach((link) => {
        link.style.display =
          this.user.role === "ADMIN" ? "inline-block" : "none";
      });
    } else {
      this.showAuth();
    }
  },

  isAdmin() {
    return this.user && this.user.role === "ADMIN";
  },
};

// Auth Forms
document.addEventListener("DOMContentLoaded", () => {
  // Tab switching
  const authTabs = document.querySelectorAll(".auth-tab");
  authTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetTab = tab.dataset.tab;

      authTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");

      document.getElementById("loginForm").style.display =
        targetTab === "login" ? "block" : "none";
      document.getElementById("registerForm").style.display =
        targetTab === "register" ? "block" : "none";

      // Clear errors
      document.getElementById("loginError").classList.remove("show");
      document.getElementById("registerError").classList.remove("show");
    });
  });

  // Login form
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;
    const errorDiv = document.getElementById("loginError");

    try {
      errorDiv.classList.remove("show");
      await Auth.login(email, password);
    } catch (error) {
      errorDiv.textContent = error.message;
      errorDiv.classList.add("show");
    }
  });

  // Register form
  document
    .getElementById("registerForm")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("registerName").value;
      const email = document.getElementById("registerEmail").value;
      const password = document.getElementById("registerPassword").value;
      const errorDiv = document.getElementById("registerError");

      try {
        errorDiv.classList.remove("show");
        await Auth.register(name, email, password);
      } catch (error) {
        errorDiv.textContent = error.message;
        errorDiv.classList.add("show");
      }
    });

  // Logout button
  document.getElementById("logoutBtn").addEventListener("click", () => {
    Auth.logout();
  });
});
