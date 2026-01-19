class API {
  constructor(baseURL) {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const token = Storage.getToken();

    const config = {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    };

    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, config);
      let data;

      try {
        data = await response.json();
      } catch (e) {
        // If response is not JSON, use the text
        const text = await response.text();
        console.error("Non-JSON response:", text, "Status:", response.status);
        throw new Error(`Server error (${response.status}): ${text}`);
      }

      if (!response.ok) {
        const errorMessage =
          data?.error || data?.message || "Error en la petición";
        console.error(`API Error ${response.status}:`, data);
        throw new Error(errorMessage);
      }

      return data;
    } catch (error) {
      console.error("API Error:", error);
      throw error;
    }
  }

  get(endpoint) {
    return this.request(endpoint, { method: "GET" });
  }

  post(endpoint, body) {
    return this.request(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  put(endpoint, body) {
    return this.request(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
    });
  }

  delete(endpoint) {
    return this.request(endpoint, { method: "DELETE" });
  }
}

const api = new API(CONFIG.API_BASE_URL);
