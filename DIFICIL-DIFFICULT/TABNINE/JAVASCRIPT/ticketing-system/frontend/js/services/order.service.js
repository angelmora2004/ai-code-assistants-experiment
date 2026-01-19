class OrderService {
  async createOrder(holdId) {
    try {
      const response = await api.post("/orders", {
        holdId,
      });
      return response.order || response;
    } catch (error) {
      throw error;
    }
  }

  async getOrderById(orderId) {
    try {
      const response = await api.get(`/orders/${orderId}`);
      return response.order || response;
    } catch (error) {
      throw error;
    }
  }

  async getMyOrders() {
    try {
      const response = await api.get("/orders/my-orders");
      return response.orders || response;
    } catch (error) {
      throw error;
    }
  }

  async processPayment(orderId, paymentData) {
    try {
      const response = await api.post(
        `/orders/${orderId}/payment`,
        paymentData
      );
      return response;
    } catch (error) {
      throw error;
    }
  }

  async cancelOrder(orderId) {
    try {
      const response = await api.delete(`/orders/${orderId}`);
      return response;
    } catch (error) {
      throw error;
    }
  }
}

const orderService = new OrderService();
