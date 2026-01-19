class QueueService {
  async joinQueue(eventId) {
    try {
      const response = await api.post(`/queue/${eventId}/join`);
      return response.position || response;
    } catch (error) {
      throw error;
    }
  }

  async leaveQueue(eventId) {
    try {
      const response = await api.post(`/queue/${eventId}/leave`);
      return response;
    } catch (error) {
      throw error;
    }
  }

  async getQueueStatus(eventId) {
    try {
      const response = await api.get(`/queue/${eventId}/status`);
      return response.status || response;
    } catch (error) {
      throw error;
    }
  }

  connectToQueue(eventId, callbacks) {
    const eventSource = new EventSource(
      `${CONFIG.API_URL}/queue/${eventId}/stream`,
      {
        withCredentials: true,
      }
    );

    eventSource.onopen = () => {
      console.log("Queue SSE connection opened");
      if (callbacks.onOpen) callbacks.onOpen();
    };

    eventSource.addEventListener("position-update", (event) => {
      const data = JSON.parse(event.data);
      if (callbacks.onPositionUpdate) callbacks.onPositionUpdate(data);
    });

    eventSource.addEventListener("admitted", (event) => {
      const data = JSON.parse(event.data);
      if (callbacks.onAdmitted) callbacks.onAdmitted(data);
      eventSource.close();
    });

    eventSource.onerror = (error) => {
      console.error("Queue SSE error:", error);
      if (callbacks.onError) callbacks.onError(error);
    };

    return eventSource;
  }
}

const queueService = new QueueService();
