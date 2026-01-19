const request = require("supertest");
const app = require("../src/server");
const pool = require("../src/config/database");

describe("Reservations API", () => {
  let adminAgent;
  let userAgent;
  let testRoomId;
  let testUserId;

  beforeAll(async () => {
    // Clean up
    await pool.query("DELETE FROM reservations");
    await pool.query("DELETE FROM rooms");
    await pool.query("DELETE FROM users WHERE email LIKE '%@test.com'");

    // Create admin user
    adminAgent = request.agent(app);
    await adminAgent.post("/auth/register").send({
      name: "Admin Test",
      email: "admin@test.com",
      password: "admin123",
    });

    // Make admin
    await pool.query(
      "UPDATE users SET role = 'ADMIN' WHERE email = 'admin@test.com'"
    );

    await adminAgent.post("/auth/login").send({
      email: "admin@test.com",
      password: "admin123",
    });

    // Create regular user
    userAgent = request.agent(app);
    const userResponse = await userAgent.post("/auth/register").send({
      name: "User Test",
      email: "user@test.com",
      password: "user123",
    });
    testUserId = userResponse.body.user.id;

    await userAgent.post("/auth/login").send({
      email: "user@test.com",
      password: "user123",
    });

    // Create test room
    const roomResponse = await adminAgent.post("/rooms").send({
      name: "Test Room",
      capacity: 10,
      resources: ["WiFi", "Projector"],
    });
    testRoomId = roomResponse.body.id;
  });

  afterAll(async () => {
    await pool.query("DELETE FROM reservations");
    await pool.query("DELETE FROM rooms");
    await pool.query("DELETE FROM users WHERE email LIKE '%@test.com'");
    await pool.end();
  });

  describe("POST /reservations", () => {
    test("should create a reservation with valid data", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(10, 0, 0, 0);

      const end = new Date(tomorrow);
      end.setUTCHours(11, 0, 0, 0);

      const response = await userAgent.post("/reservations").send({
        roomId: testRoomId,
        start: tomorrow.toISOString(),
        end: end.toISOString(),
      });

      expect(response.status).toBe(201);
      expect(response.body.room_id).toBe(testRoomId);
      expect(response.body.status).toBe("CONFIRMED");
    });

    test("should not allow reservation outside allowed hours", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(7, 0, 0, 0); // Before 08:00

      const end = new Date(tomorrow);
      end.setUTCHours(8, 0, 0, 0);

      const response = await userAgent.post("/reservations").send({
        roomId: testRoomId,
        start: tomorrow.toISOString(),
        end: end.toISOString(),
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain("between 08:00 and 20:00");
    });

    test("should not allow reservation ending after 20:00", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(19, 0, 0, 0);

      const end = new Date(tomorrow);
      end.setUTCHours(21, 0, 0, 0); // After 20:00

      const response = await userAgent.post("/reservations").send({
        roomId: testRoomId,
        start: tomorrow.toISOString(),
        end: end.toISOString(),
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain("before or at 20:00");
    });

    test("should detect overlapping reservations", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(10, 30, 0, 0); // Overlaps with existing 10:00-11:00

      const end = new Date(tomorrow);
      end.setUTCHours(11, 30, 0, 0);

      const response = await userAgent.post("/reservations").send({
        roomId: testRoomId,
        start: tomorrow.toISOString(),
        end: end.toISOString(),
      });

      expect(response.status).toBe(409);
      expect(response.body.error).toContain("conflicts");
    });

    test("should enforce max 2 active reservations per user", async () => {
      const dayAfterTomorrow = new Date();
      dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);
      dayAfterTomorrow.setUTCHours(10, 0, 0, 0);

      const end1 = new Date(dayAfterTomorrow);
      end1.setUTCHours(11, 0, 0, 0);

      // Create second reservation (user already has one)
      await userAgent.post("/reservations").send({
        roomId: testRoomId,
        start: dayAfterTomorrow.toISOString(),
        end: end1.toISOString(),
      });

      // Try to create third reservation
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      nextWeek.setUTCHours(10, 0, 0, 0);

      const end2 = new Date(nextWeek);
      end2.setUTCHours(11, 0, 0, 0);

      const response = await userAgent.post("/reservations").send({
        roomId: testRoomId,
        start: nextWeek.toISOString(),
        end: end2.toISOString(),
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain(
        "maximum number of active reservations"
      );
    });
  });

  describe("GET /reservations", () => {
    test("should list reservations", async () => {
      const response = await userAgent.get("/reservations");

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.pagination).toBeDefined();
    });

    test("should filter by room", async () => {
      const response = await userAgent.get(
        `/reservations?roomId=${testRoomId}`
      );

      expect(response.status).toBe(200);
      expect(response.body.data.every((r) => r.room_id === testRoomId)).toBe(
        true
      );
    });
  });

  describe("GET /my/reservations", () => {
    test("should get current user reservations", async () => {
      const response = await userAgent.get("/my/reservations");

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.every((r) => r.user_id === testUserId)).toBe(
        true
      );
    });
  });

  describe("PATCH /reservations/:id/cancel", () => {
    test("should cancel own reservation", async () => {
      const myReservations = await userAgent.get("/my/reservations");
      const reservationId = myReservations.body.data[0].id;

      const response = await userAgent.patch(
        `/reservations/${reservationId}/cancel`
      );

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("CANCELLED");
    });

    test("should not cancel reservation less than 30 minutes before start", async () => {
      // Create reservation starting in 20 minutes
      const soon = new Date(Date.now() + 20 * 60 * 1000);
      const end = new Date(soon.getTime() + 60 * 60 * 1000);

      const createResponse = await userAgent.post("/reservations").send({
        roomId: testRoomId,
        start: soon.toISOString(),
        end: end.toISOString(),
      });

      const reservationId = createResponse.body.id;

      const response = await userAgent.patch(
        `/reservations/${reservationId}/cancel`
      );

      expect(response.status).toBe(400);
      expect(response.body.error).toContain("at least 30 minutes");
    });
  });

  describe("GET /rooms/:id/availability", () => {
    test("should return availability for a date", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateString = tomorrow.toISOString().split("T")[0];

      const response = await userAgent.get(
        `/rooms/${testRoomId}/availability?date=${dateString}`
      );

      expect(response.status).toBe(200);
      expect(response.body.date).toBe(dateString);
      expect(response.body.occupied).toBeInstanceOf(Array);
      expect(response.body.available).toBeInstanceOf(Array);
    });

    test("should require date parameter", async () => {
      const response = await userAgent.get(`/rooms/${testRoomId}/availability`);

      expect(response.status).toBe(400);
      expect(response.body.error).toContain("Date parameter is required");
    });
  });

  describe("Daily hours limit", () => {
    beforeEach(async () => {
      // Clean reservations for clean test
      await pool.query("DELETE FROM reservations");
    });

    test("should enforce max 3 hours per day per user", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Create 2-hour reservation
      const start1 = new Date(tomorrow);
      start1.setUTCHours(10, 0, 0, 0);
      const end1 = new Date(tomorrow);
      end1.setUTCHours(12, 0, 0, 0);

      await userAgent.post("/reservations").send({
        roomId: testRoomId,
        start: start1.toISOString(),
        end: end1.toISOString(),
      });

      // Try to create another 2-hour reservation (would exceed 3 hours limit)
      const start2 = new Date(tomorrow);
      start2.setUTCHours(14, 0, 0, 0);
      const end2 = new Date(tomorrow);
      end2.setUTCHours(16, 0, 0, 0);

      const response = await userAgent.post("/reservations").send({
        roomId: testRoomId,
        start: start2.toISOString(),
        end: end2.toISOString(),
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain(
        "exceeded the maximum daily reservation hours"
      );
    });
  });
});
