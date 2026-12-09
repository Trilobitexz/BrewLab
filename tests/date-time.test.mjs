import assert from 'node:assert/strict';
import test from 'node:test';
import { addCalendarDays, calendarDaysBetween, dateKeyFromLocalDate, dateKeyInTimeZone, fmtDate, fmtTime, isValidDateOnly } from '../src/shared/date-time.js';

test('date-only values are strict Gregorian calendar days', () => {
  assert.equal(isValidDateOnly('2024-02-29'), true);
  assert.equal(isValidDateOnly('2026-02-29'), false);
  assert.equal(isValidDateOnly('2026-02-30'), false);
  assert.equal(isValidDateOnly('2026-2-03'), false);
  assert.equal(isValidDateOnly(''), false);
});

test('calendar-day arithmetic is stable across daylight-saving transitions', () => {
  assert.equal(calendarDaysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(calendarDaysBetween('2026-11-01', '2026-11-02'), 1);
  assert.equal(addCalendarDays('2026-03-08', -1), '2026-03-07');
  assert.equal(addCalendarDays('2026-03-08', 1), '2026-03-09');
});

test('timestamps map to the selected calendar zone while formatters share safe zone handling', () => {
  const timestamp = '2026-12-08T16:30:00.000Z';
  assert.equal(dateKeyInTimeZone(timestamp, 'Asia/Taipei'), '2026-12-09');
  assert.equal(dateKeyInTimeZone(timestamp, 'UTC'), '2026-12-08');
  assert.equal(dateKeyInTimeZone(timestamp, 'not/a-zone'), '2026-12-08');
  assert.match(fmtDate(timestamp, 'Asia/Taipei'), /12月9日/);
  assert.match(fmtTime(timestamp, 'Asia/Taipei'), /00:30/);
  assert.equal(dateKeyFromLocalDate(new Date(2026, 11, 9, 12)), '2026-12-09');
});
