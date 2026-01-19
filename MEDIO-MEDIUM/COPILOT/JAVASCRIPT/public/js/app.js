// Main App Initialization
document.addEventListener("DOMContentLoaded", async () => {
  // Initialize auth
  await Auth.init();

  // Initialize router if authenticated
  if (Auth.isAuthenticated) {
    Router.init();
  }
});
