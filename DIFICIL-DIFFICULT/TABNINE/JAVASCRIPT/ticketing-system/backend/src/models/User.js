class User {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.role = data.role;
    this.createdAt = data.created_at;
  }

  static fromDatabase(row) {
    return new User(row);
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      role: this.role,
      createdAt: this.createdAt
    };
  }

  isAdmin() {
    return this.role === 'ADMIN';
  }
}

module.exports = User;