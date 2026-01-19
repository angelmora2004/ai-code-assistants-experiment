class StorageManager {
    constructor() {
        this.TOKEN_KEY = 'ticketing_token';
        this.USER_KEY = 'ticketing_user';
    }

    setToken(token) {
        localStorage.setItem(this.TOKEN_KEY, token);
    }

    getToken() {
        return localStorage.getItem(this.TOKEN_KEY);
    }

    removeToken() {
        localStorage.removeItem(this.TOKEN_KEY);
    }

    setUser(user) {
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    }

    getUser() {
        const user = localStorage.getItem(this.USER_KEY);
        return user ? JSON.parse(user) : null;
    }

    removeUser() {
        localStorage.removeItem(this.USER_KEY);
    }

    clear() {
        this.removeToken();
        this.removeUser();
    }

    isAuthenticated() {
        return !!this.getToken();
    }
}

const Storage = new StorageManager();