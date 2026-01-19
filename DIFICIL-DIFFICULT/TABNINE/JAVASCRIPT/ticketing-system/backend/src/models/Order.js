class Order {
  constructor(data) {
    this.id = data.id;
    this.userId = data.user_id;
    this.eventId = data.event_id;
    this.holdId = data.hold_id;
    this.total = parseFloat(data.total);
    this.status = data.status;
    this.createdAt = data.created_at;
    this.paidAt = data.paid_at;
  }

  static fromDatabase(row) {
    return new Order(row);
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      eventId: this.eventId,
      holdId: this.holdId,
      total: this.total,
      status: this.status,
      createdAt: this.createdAt,
      paidAt: this.paidAt
    };
  }

  isPending() {
    return this.status === 'PENDING';
  }

  isPaid() {
    return this.status === 'PAID';
  }

  isFailed() {
    return this.status === 'FAILED';
  }
}

module.exports = Order;