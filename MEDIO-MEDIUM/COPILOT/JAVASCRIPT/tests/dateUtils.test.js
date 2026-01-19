const dateUtils = require("../src/utils/dateUtils");

describe("DateUtils", () => {
  describe("parseISODate", () => {
    test("should parse valid ISO-8601 date", () => {
      const date = dateUtils.parseISODate("2024-01-15T10:00:00.000Z");
      expect(date).toBeInstanceOf(Date);
      expect(date.toISOString()).toBe("2024-01-15T10:00:00.000Z");
    });

    test("should throw error for invalid date", () => {
      expect(() => dateUtils.parseISODate("invalid")).toThrow(
        "Invalid date format"
      );
    });
  });

  describe("isWithinAllowedHours", () => {
    test("should return true for 08:00 UTC", () => {
      const date = new Date("2024-01-15T08:00:00.000Z");
      expect(dateUtils.isWithinAllowedHours(date)).toBe(true);
    });

    test("should return true for 19:59 UTC", () => {
      const date = new Date("2024-01-15T19:59:00.000Z");
      expect(dateUtils.isWithinAllowedHours(date)).toBe(true);
    });

    test("should return false for 07:59 UTC", () => {
      const date = new Date("2024-01-15T07:59:00.000Z");
      expect(dateUtils.isWithinAllowedHours(date)).toBe(false);
    });

    test("should return false for 20:00 UTC", () => {
      const date = new Date("2024-01-15T20:00:00.000Z");
      expect(dateUtils.isWithinAllowedHours(date)).toBe(false);
    });
  });

  describe("endsAfterAllowedHours", () => {
    test("should return false for 20:00 UTC", () => {
      const date = new Date("2024-01-15T20:00:00.000Z");
      expect(dateUtils.endsAfterAllowedHours(date)).toBe(false);
    });

    test("should return true for 20:01 UTC", () => {
      const date = new Date("2024-01-15T20:01:00.000Z");
      expect(dateUtils.endsAfterAllowedHours(date)).toBe(true);
    });
  });

  describe("getDurationInHours", () => {
    test("should calculate 1 hour duration", () => {
      const start = new Date("2024-01-15T10:00:00.000Z");
      const end = new Date("2024-01-15T11:00:00.000Z");
      expect(dateUtils.getDurationInHours(start, end)).toBe(1);
    });

    test("should calculate 2.5 hours duration", () => {
      const start = new Date("2024-01-15T10:00:00.000Z");
      const end = new Date("2024-01-15T12:30:00.000Z");
      expect(dateUtils.getDurationInHours(start, end)).toBe(2.5);
    });
  });

  describe("timeRangesOverlap", () => {
    test("should detect overlap", () => {
      const start1 = new Date("2024-01-15T10:00:00.000Z");
      const end1 = new Date("2024-01-15T12:00:00.000Z");
      const start2 = new Date("2024-01-15T11:00:00.000Z");
      const end2 = new Date("2024-01-15T13:00:00.000Z");

      expect(dateUtils.timeRangesOverlap(start1, end1, start2, end2)).toBe(
        true
      );
    });

    test("should not detect overlap for adjacent times", () => {
      const start1 = new Date("2024-01-15T10:00:00.000Z");
      const end1 = new Date("2024-01-15T12:00:00.000Z");
      const start2 = new Date("2024-01-15T12:00:00.000Z");
      const end2 = new Date("2024-01-15T14:00:00.000Z");

      expect(dateUtils.timeRangesOverlap(start1, end1, start2, end2)).toBe(
        false
      );
    });
  });

  describe("canCancel", () => {
    test("should allow cancellation more than 30 minutes before", () => {
      const future = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      expect(dateUtils.canCancel(future)).toBe(true);
    });

    test("should not allow cancellation less than 30 minutes before", () => {
      const soon = new Date(Date.now() + 20 * 60 * 1000); // 20 minutes from now
      expect(dateUtils.canCancel(soon)).toBe(false);
    });
  });
});
