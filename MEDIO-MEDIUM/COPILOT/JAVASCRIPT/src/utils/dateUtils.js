/**
 * Parse ISO-8601 date string to Date object
 */
function parseISODate(dateString) {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    throw new Error("Invalid date format");
  }
  return date;
}

/**
 * Get UTC hour from a date
 */
function getUTCHour(date) {
  return date.getUTCHours() + date.getUTCMinutes() / 60;
}

/**
 * Check if a time is within allowed hours (08:00-20:00 UTC)
 */
function isWithinAllowedHours(date) {
  const hour = getUTCHour(date);
  return hour >= 8 && hour < 20;
}

/**
 * Check if end time is after 20:00 UTC
 */
function endsAfterAllowedHours(date) {
  const hour = getUTCHour(date);
  return hour > 20;
}

/**
 * Get date in YYYY-MM-DD format (UTC)
 */
function getDateString(date) {
  return date.toISOString().split("T")[0];
}

/**
 * Calculate duration in hours
 */
function getDurationInHours(start, end) {
  return (end - start) / (1000 * 60 * 60);
}

/**
 * Check if two time ranges overlap
 */
function timeRangesOverlap(start1, end1, start2, end2) {
  return start1 < end2 && start2 < end1;
}

/**
 * Get start of day in UTC
 */
function getStartOfDay(date) {
  const d = new Date(date);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0)
  );
}

/**
 * Get end of day in UTC
 */
function getEndOfDay(date) {
  const d = new Date(date);
  return new Date(
    Date.UTC(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate(),
      23,
      59,
      59,
      999
    )
  );
}

/**
 * Check if a date is in the past
 */
function isInPast(date) {
  return date < new Date();
}

/**
 * Check if cancellation is allowed (at least 30 minutes before start)
 */
function canCancel(startTime) {
  const now = new Date();
  const thirtyMinutesFromNow = new Date(now.getTime() + 30 * 60 * 1000);
  return new Date(startTime) > thirtyMinutesFromNow;
}

module.exports = {
  parseISODate,
  getUTCHour,
  isWithinAllowedHours,
  endsAfterAllowedHours,
  getDateString,
  getDurationInHours,
  timeRangesOverlap,
  getStartOfDay,
  getEndOfDay,
  isInPast,
  canCancel,
};
