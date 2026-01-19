class SSEService {
  constructor() {
    this.clients = new Map(); // eventId -> Set of response objects
  }
  
  addClient(eventId, res) {
    if (!this.clients.has(eventId)) {
      this.clients.set(eventId, new Set());
    }
    
    this.clients.get(eventId).add(res);
    
    console.log(`Client connected to event ${eventId}. Total clients: ${this.clients.get(eventId).size}`);
  }
  
  removeClient(eventId, res) {
    if (this.clients.has(eventId)) {
      this.clients.get(eventId).delete(res);
      
      if (this.clients.get(eventId).size === 0) {
        this.clients.delete(eventId);
      }
      
      console.log(`Client disconnected from event ${eventId}`);
    }
  }
  
  broadcast(eventId, event, data) {
    if (!this.clients.has(eventId)) {
      return;
    }
    
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    const deadClients = [];
    
    for (const client of this.clients.get(eventId)) {
      try {
        client.write(message);
      } catch (error) {
        console.error('Error sending SSE message:', error);
        deadClients.push(client);
      }
    }
    
    // Clean up dead connections
    for (const client of deadClients) {
      this.removeClient(eventId, client);
    }
  }
  
  sendSeatHeld(eventId, seatIds) {
    this.broadcast(eventId, 'SeatHeld', { seatIds });
  }
  
  sendSeatReleased(eventId, seatIds) {
    this.broadcast(eventId, 'SeatReleased', { seatIds });
  }
  
  sendSeatSold(eventId, seatIds) {
    this.broadcast(eventId, 'SeatSold', { seatIds });
  }
  
  sendEventSoldOut(eventId) {
    this.broadcast(eventId, 'EventSoldOut', { eventId });
  }
  
  sendQueueAdmitted(eventId, queueIds) {
    this.broadcast(eventId, 'QueueAdmitted', { queueIds });
  }
}

module.exports = new SSEService();