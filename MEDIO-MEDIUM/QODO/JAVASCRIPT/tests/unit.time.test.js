import { withinBusinessHours, durationHours, isCancellable } from '../src/utils/time.js';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';

dayjs.extend(utc);

test('within business hours valid', () => {
  const d = dayjs().utc().startOf('day').add(1, 'day').format('YYYY-MM-DD');
  expect(withinBusinessHours(`${d}T08:00:00Z`, `${d}T10:00:00Z`)).toBe(true);
  expect(withinBusinessHours(`${d}T07:59:59Z`, `${d}T10:00:00Z`)).toBe(false);
  expect(withinBusinessHours(`${d}T08:00:00Z`, `${d}T20:00:01Z`)).toBe(false);
});

test('duration hours', () => {
  const d = dayjs().utc().startOf('day').add(1, 'day').format('YYYY-MM-DD');
  expect(durationHours(`${d}T08:00:00Z`, `${d}T11:00:00Z`)).toBe(3);
});

test('is cancellable 30+ minutes before', () => {
  const start = dayjs().utc().add(31, 'minute').toISOString();
  expect(isCancellable(start)).toBe(true);
  const start2 = dayjs().utc().add(29, 'minute').toISOString();
  expect(isCancellable(start2)).toBe(false);
});
