class App {
  constructor() {
    this.authComponent = null;
    this.eventsComponent = null;
    this.eventDetailComponent = null;
    this.seatSelectionComponent = null;
    this.queueComponent = null;
    this.orderComponent = null;
    this.adminComponent = null;

    this.currentView = "eventsView";
    this.loadingSpinner = document.getElementById("loadingSpinner");

    this.initializeApp();
  }

  initializeComponents() {
    if (!this.authComponent) this.authComponent = new AuthComponent();
    if (!this.eventsComponent) this.eventsComponent = new EventsComponent();
    if (!this.eventDetailComponent)
      this.eventDetailComponent = new EventDetailComponent();
    if (!this.seatSelectionComponent)
      this.seatSelectionComponent = new SeatSelectionComponent();
    if (!this.queueComponent) this.queueComponent = new QueueComponent();
    if (!this.orderComponent) this.orderComponent = new OrderComponent();
    if (!this.adminComponent) this.adminComponent = new AdminComponent();
  }

  initializeApp() {
    this.initializeComponents();
    this.setupNavigation();
    this.updateAuthUI();

    // Load initial view
    if (authService.isAuthenticated()) {
      this.showView("eventsView");
      this.eventsComponent.loadEvents();
    } else {
      this.showView("eventsView");
      this.eventsComponent.loadEvents();
    }
  }

  setupNavigation() {
    // Nav links
    document.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const href = link.getAttribute("href");

        if (href === "#events") {
          this.showView("eventsView");
          this.eventsComponent.loadEvents();
        } else if (href === "#my-orders") {
          this.showMyOrders();
        } else if (href === "#admin") {
          this.showAdmin();
        }

        // Update active link
        document
          .querySelectorAll(".nav-link")
          .forEach((l) => l.classList.remove("active"));
        link.classList.add("active");
      });
    });

    // Back buttons
    const backToEvents = document.getElementById("backToEvents");
    if (backToEvents) {
      backToEvents.addEventListener("click", () => {
        this.showView("eventsView");
        this.eventsComponent.loadEvents();
      });
    }

    const backToEventDetail = document.getElementById("backToEventDetail");
    if (backToEventDetail) {
      backToEventDetail.addEventListener("click", () => {
        if (this.seatSelectionComponent.currentEvent) {
          this.showEventDetail(this.seatSelectionComponent.currentEvent._id);
          this.seatSelectionComponent.cleanup();
        }
      });
    }
  }

  updateAuthUI() {
    const navAuth = document.getElementById("navAuth");
    const navUser = document.getElementById("navUser");
    const userName = document.getElementById("userName");
    const myOrdersLink = document.getElementById("myOrdersLink");
    const adminLink = document.getElementById("adminLink");

    if (authService.isAuthenticated()) {
      const user = authService.getCurrentUser();

      navAuth.style.display = "none";
      navUser.style.display = "flex";
      myOrdersLink.style.display = "block";

      // Show admin link only for admin users
      if (adminLink && user && user.role === "ADMIN") {
        adminLink.style.display = "block";
      } else if (adminLink) {
        adminLink.style.display = "none";
      }

      if (userName && user) {
        userName.textContent = user.name;
      }
    } else {
      navAuth.style.display = "flex";
      navUser.style.display = "none";
      myOrdersLink.style.display = "none";
      if (adminLink) {
        adminLink.style.display = "none";
      }
    }
  }

  showView(viewId) {
    // Hide all views
    document.querySelectorAll(".view").forEach((view) => {
      view.classList.remove("active");
    });

    // Show selected view
    const view = document.getElementById(viewId);
    if (view) {
      view.classList.add("active");
      this.currentView = viewId;
    }
  }

  showEventDetail(eventId) {
    this.showView("eventDetailView");
    this.eventDetailComponent.loadEvent(eventId);
  }

  showSeatSelection(eventId) {
    this.showView("seatSelectionView");
    this.seatSelectionComponent.loadSeats(eventId);
  }

  showQueue(eventId) {
    this.showView("queueView");
    this.queueComponent.joinQueue(eventId);
  }

  showOrderConfirmation(orderId) {
    this.showView("orderConfirmationView");
    this.orderComponent.showOrderConfirmation(orderId);
  }

  showMyOrders() {
    if (!authService.isAuthenticated()) {
      Toast.warning("Debes iniciar sesión para ver tus órdenes");
      this.authComponent.showLoginModal();
      return;
    }

    this.showView("myOrdersView");
    this.orderComponent.loadMyOrders();
  }

  showAdmin() {
    if (!authService.isAuthenticated()) {
      Toast.warning("Debes iniciar sesión");
      this.authComponent.showLoginModal();
      return;
    }

    const user = authService.getCurrentUser();
    if (user.role !== "ADMIN") {
      Toast.error("No tienes permisos de administrador");
      return;
    }

    this.showView("adminView");
    this.adminComponent.loadEvents();
  }

  showLoading() {
    if (this.loadingSpinner) {
      this.loadingSpinner.style.display = "flex";
    }
  }

  hideLoading() {
    if (this.loadingSpinner) {
      this.loadingSpinner.style.display = "none";
    }
  }

  handleAuthSuccess() {
    this.updateAuthUI();
    Toast.success("Sesión iniciada correctamente");

    // Reload current view if needed
    if (this.currentView === "eventsView") {
      this.eventsComponent.loadEvents();
    }
  }

  handleLogout() {
    authService.logout();
    this.updateAuthUI();
    Toast.info("Sesión cerrada");

    // Return to events view
    this.showView("eventsView");
    this.eventsComponent.loadEvents();
  }
}

// Initialize app when DOM is ready
let app;
let adminComponent;
document.addEventListener("DOMContentLoaded", () => {
  app = new App();
  adminComponent = app.adminComponent;
});
