class Hold {
  constructor(data) {
    this.id = data.id;
    this.eventId = data.event_id;
    this.userId = data.user_id;
    this.expiresAt = data.expires_at;
    this.createdAt = data.created_at;
    this.seats = data.seats || [];
  }

  static fromDatabase(row) {
    return new Hold(row);
  }

  toJSON() {
    return {
      id: this.id,
      eventId: this.eventId,
      userId: this.userId,
      expiresAt: this.expiresAt,
      createdAt: this.createdAt,
      seats: this.seats
    };
  }

  isExpired() {
    return new Date(this.expiresAt) < new Date();
  }

  getRemainingTime() {
    const now = new Date();
    const expires = new Date(this.expiresAt);
    return Math.max(0, expires - now);
  }

  getRemainingSeconds() {
    return Math.floor(this.getRemainingTime() / 1000);
  }
}

module.exports = Hold;