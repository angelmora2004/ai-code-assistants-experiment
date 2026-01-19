class EventService {
  async getEvents() {
    try {
      const response = await api.get("/events");
      return response.events;
    } catch (error) {
      throw error;
    }
  }

  async getEventById(eventId) {
    try {
      const response = await api.get(`/events/${eventId}`);
      return response.event;
    } catch (error) {
      throw error;
    }
  }

  async getEventSeats(eventId) {
    try {
      const response = await api.get(`/events/${eventId}/seats`);
      return response.seats;
    } catch (error) {
      throw error;
    }
  }

  async holdSeats(eventId, seatIds, queueToken) {
    try {
      const payload = { eventId, seatIds };
      if (queueToken) {
        payload.queueToken = queueToken;
      }
      const response = await api.post(`/holds`, payload);
      return response.hold || response;
    } catch (error) {
      throw error;
    }
  }

  async releaseSeats(eventId, seatIds) {
    try {
      const response = await api.post(`/holds/release`, { eventId, seatIds });
      return response;
    } catch (error) {
      throw error;
    }
  }

  async createEvent(eventData) {
    try {
      const response = await api.post("/events", eventData);
      return response.eventId || response;
    } catch (error) {
      throw error;
    }
  }

  async updateEvent(eventId, eventData) {
    try {
      const response = await api.put(`/events/${eventId}`, eventData);
      return response;
    } catch (error) {
      throw error;
    }
  }

  async deleteEvent(eventId) {
    try {
      const response = await api.delete(`/events/${eventId}`);
      return response;
    } catch (error) {
      throw error;
    }
  }
}

const eventService = new EventService();
