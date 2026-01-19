class AuthService {
  constructor() {
    this.currentUser = null;
    this.token = Storage.getToken();

    if (this.token) {
      this.loadCurrentUser();
    }
  }

  async login(email, password) {
    try {
      const response = await api.post("/auth/login", { email, password });

      this.token = response.token;
      this.currentUser = response.user;

      Storage.setToken(response.token);
      Storage.setUser(response.user);

      return { token: response.token, user: response.user };
    } catch (error) {
      throw error;
    }
  }

  async register(name, email, password) {
    try {
      const response = await api.post("/auth/register", {
        name,
        email,
        password,
      });

      this.token = response.token;
      this.currentUser = response.user;

      Storage.setToken(response.token);
      Storage.setUser(response.user);

      return response;
    } catch (error) {
      throw error;
    }
  }

  logout() {
    this.token = null;
    this.currentUser = null;

    Storage.removeToken();
    Storage.removeUser();
  }

  async loadCurrentUser() {
    try {
      const user = Storage.getUser();
      if (user) {
        this.currentUser = user;
      }
    } catch (error) {
      this.logout();
    }
  }

  isAuthenticated() {
    return !!this.token;
  }

  getCurrentUser() {
    return this.currentUser;
  }

  getToken() {
    return this.token;
  }
}

const authService = new AuthService();
