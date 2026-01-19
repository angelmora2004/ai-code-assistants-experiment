const request = require("supertest");
const app = require("../src/server");
const pool = require("../src/config/database");
const bcrypt = require("bcrypt");

describe("Authentication API", () => {
  beforeAll(async () => {
    // Clean up test data
    await pool.query("DELETE FROM reservations");
    await pool.query("DELETE FROM rooms");
    await pool.query("DELETE FROM users WHERE email LIKE '%@test.com'");
  });

  afterAll(async () => {
    // Clean up
    await pool.query("DELETE FROM reservations");
    await pool.query("DELETE FROM rooms");
    await pool.query("DELETE FROM users WHERE email LIKE '%@test.com'");
    await pool.end();
  });

  describe("POST /auth/register", () => {
    test("should register a new user", async () => {
      const response = await request(app).post("/auth/register").send({
        name: "Test User",
        email: "test@test.com",
        password: "password123",
      });

      expect(response.status).toBe(201);
      expect(response.body.user).toHaveProperty("id");
      expect(response.body.user.email).toBe("test@test.com");
      expect(response.body.user.role).toBe("USER");
    });

    test("should not register duplicate email", async () => {
      const response = await request(app).post("/auth/register").send({
        name: "Test User 2",
        email: "test@test.com",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain("already registered");
    });

    test("should validate password length", async () => {
      const response = await request(app).post("/auth/register").send({
        name: "Test User",
        email: "test2@test.com",
        password: "12345",
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain("at least 6 characters");
    });

    test("should validate email format", async () => {
      const response = await request(app).post("/auth/register").send({
        name: "Test User",
        email: "invalid-email",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain("Invalid email format");
    });
  });

  describe("POST /auth/login", () => {
    test("should login with valid credentials", async () => {
      const response = await request(app).post("/auth/login").send({
        email: "test@test.com",
        password: "password123",
      });

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe("test@test.com");
      expect(response.headers["set-cookie"]).toBeDefined();
    });

    test("should not login with invalid password", async () => {
      const response = await request(app).post("/auth/login").send({
        email: "test@test.com",
        password: "wrongpassword",
      });

      expect(response.status).toBe(401);
      expect(response.body.error).toContain("Invalid email or password");
    });

    test("should not login with non-existent email", async () => {
      const response = await request(app).post("/auth/login").send({
        email: "nonexistent@test.com",
        password: "password123",
      });

      expect(response.status).toBe(401);
      expect(response.body.error).toContain("Invalid email or password");
    });
  });

  describe("GET /auth/me", () => {
    test("should return current user when authenticated", async () => {
      const agent = request.agent(app);

      await agent.post("/auth/login").send({
        email: "test@test.com",
        password: "password123",
      });

      const response = await agent.get("/auth/me");

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe("test@test.com");
    });

    test("should return 401 when not authenticated", async () => {
      const response = await request(app).get("/auth/me");

      expect(response.status).toBe(401);
    });
  });
});
