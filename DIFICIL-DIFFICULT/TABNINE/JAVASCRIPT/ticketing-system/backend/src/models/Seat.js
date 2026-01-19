class Seat {
  constructor(data) {
    this.id = data.id;
    this.venueId = data.venue_id;
    this.section = data.section;
    this.row = data.row;
    this.number = data.number;
    this.status = data.status;
    this.price = data.price;
  }

  static fromDatabase(row) {
    return new Seat(row);
  }

  toJSON() {
    return {
      id: this.id,
      venueId: this.venueId,
      section: this.section,
      row: this.row,
      number: this.number,
      status: this.status,
      price: this.price
    };
  }

  isAvailable() {
    return this.status === 'AVAILABLE';
  }

  isHeld() {
    return this.status === 'HELD';
  }

  isSold() {
    return this.status === 'SOLD';
  }

  getDisplayName() {
    return `${this.section}-${this.row}${this.number}`;
  }
}

module.exports = Seat;