import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';

dayjs.extend(utc);

export const BUSINESS_START = 8; // 08:00 UTC
export const BUSINESS_END = 20; // 20:00 UTC

export function toUtc(d) {
  return dayjs(d).utc();
}

export function isIsoUtcString(s) {
  const d = dayjs(s);
  return d.isValid() && s.includes('T') && s.endsWith('Z');
}

export function sameDayUtc(a, b) {
  const da = toUtc(a);
  const db = toUtc(b);
  return da.format('YYYY-MM-DD') === db.format('YYYY-MM-DD');
}

export function withinBusinessHours(startIso, endIso) {
  const s = toUtc(startIso);
  const e = toUtc(endIso);
  if (!s.isValid() || !e.isValid() || !s.isBefore(e)) return false;
  // both on same day window 08:00-20:00
  const open = s.startOf('day').add(BUSINESS_START, 'hour');
  const close = s.startOf('day').add(BUSINESS_END, 'hour');
  const sameDay = s.format('YYYY-MM-DD') === e.format('YYYY-MM-DD') && s.format('YYYY-MM-DD') === open.format('YYYY-MM-DD');
  const sOk = s.isAfter(open) || s.isSame(open);
  const eOk = e.isBefore(close) || e.isSame(close);
  return sameDay && sOk && eOk;
}

export function durationHours(startIso, endIso) {
  const s = toUtc(startIso);
  const e = toUtc(endIso);
  return e.diff(s, 'minute') / 60;
}

export function isCancellable(startIso) {
  const s = toUtc(startIso);
  const now = dayjs().utc();
  return s.diff(now, 'minute') >= 30;
}

export function dayAvailabilityIntervals(booked, dateStr) {
  // booked: array of { start: ISO, end: ISO } in UTC for that day
  const open = dayjs.utc(dateStr + 'T00:00:00Z').add(BUSINESS_START, 'hour');
  const close = dayjs.utc(dateStr + 'T00:00:00Z').add(BUSINESS_END, 'hour');
  const intervals = [];
  let cursor = open;
  const sorted = booked
    .map(b => ({ start: dayjs.utc(b.start), end: dayjs.utc(b.end) }))
    .sort((a, b) => a.start.valueOf() - b.start.valueOf());
  for (const b of sorted) {
    if (b.start.isAfter(cursor)) {
      intervals.push({ free: true, start: cursor.toISOString(), end: b.start.toISOString() });
    }
    intervals.push({ free: false, start: b.start.toISOString(), end: b.end.toISOString() });
    cursor = b.end;
  }
  if (cursor.isBefore(close)) intervals.push({ free: true, start: cursor.toISOString(), end: close.toISOString() });
  return intervals;
}
