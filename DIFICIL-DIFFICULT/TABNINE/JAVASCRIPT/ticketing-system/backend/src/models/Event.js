class Event {
  constructor(data) {
    this.id = data.id;
    this.venueId = data.venue_id;
    this.name = data.name;
    this.startAt = data.start_at;
    this.status = data.status;
    this.highDemand = data.high_demand;
    this.createdAt = data.created_at;
  }

  static fromDatabase(row) {
    return new Event(row);
  }

  toJSON() {
    return {
      id: this.id,
      venueId: this.venueId,
      name: this.name,
      startAt: this.startAt,
      status: this.status,
      highDemand: this.highDemand,
      createdAt: this.createdAt
    };
  }

  isAvailable() {
    return this.status === 'EN_VENTA';
  }

  isSoldOut() {
    return this.status === 'AGOTADO';
  }

  requiresQueue() {
    return this.highDemand;
  }
}

module.exports = Event;