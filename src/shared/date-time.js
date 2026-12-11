import { getLocale } from './locale.js';

const DEFAULT_TIME_ZONE = 'Asia/Taipei';

function asDate(value) {
  if (value === undefined || value === null || value === '') return null;
  try {
    const date = value && typeof value.toDate === 'function' ? value.toDate() : new Date(value);
    return date instanceof Date && Number.isFinite(date.getTime()) ? date : null;
  } catch {
    return null;
  }
}

export function normalizeTimeZone(timeZone, fallback = 'UTC') {
  for (const candidate of [timeZone, fallback, 'UTC']) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(new Date(0));
      return candidate;
    } catch {
      // Try the configured fallback, then UTC.
    }
  }
  return 'UTC';
}

export function isValidDateOnly(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function dateKeyFromLocalDate(value = new Date()) {
  const date = asDate(value);
  if (!date) return null;
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function dateKeyInTimeZone(value, timeZone = DEFAULT_TIME_ZONE, fallback = 'UTC') {
  const date = asDate(value);
  if (!date) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: normalizeTimeZone(timeZone, fallback),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const part = type => parts.find(item => item.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function dateKeyToUtcDate(value) {
  if (!isValidDateOnly(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

export function calendarDaysBetween(startDateKey, endDateKey) {
  const start = dateKeyToUtcDate(startDateKey);
  const end = dateKeyToUtcDate(endDateKey);
  if (!start || !end) return null;
  return Math.round((end.getTime() - start.getTime()) / 86400000);
}

export function addCalendarDays(dateKey, amount) {
  const date = dateKeyToUtcDate(dateKey);
  const days = Number(amount);
  if (!date || !Number.isInteger(days)) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDateKey(dateKey, options = {}) {
  const date = dateKeyToUtcDate(dateKey);
  if (!date) return '';
  const { locale = getLocale(), ...formatOptions } = options;
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...formatOptions }).format(date);
}

export function fmtDate(value, timeZone = DEFAULT_TIME_ZONE) {
  const date = asDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(getLocale(), { month: 'short', day: 'numeric', timeZone: normalizeTimeZone(timeZone) }).format(date);
}

export function fmtLong(value, timeZone = DEFAULT_TIME_ZONE) {
  const date = asDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(getLocale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: normalizeTimeZone(timeZone) }).format(date);
}

export function fmtTime(value, timeZone = DEFAULT_TIME_ZONE) {
  const date = asDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(getLocale(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: normalizeTimeZone(timeZone) }).format(date);
}
