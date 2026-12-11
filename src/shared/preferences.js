import { normalizeLocale } from './locale.js';

export const SUPPORTED_TIME_ZONES = [
  'Asia/Taipei',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Singapore',
  'Asia/Hong_Kong',
  'Australia/Sydney',
  'Europe/London',
  'Europe/Paris',
  'America/Los_Angeles',
  'America/New_York',
  'UTC'
];

const DEFAULTS = {
  locale: 'zh-TW',
  sensoryMode: 'simple',
  timezone: 'Asia/Taipei',
  weightUnit: 'g',
  temperatureUnit: 'C'
};

export function normalizePreferences(values, defaults = DEFAULTS) {
  const stored = values && typeof values === 'object' && !Array.isArray(values) ? values : {};
  const preferences = { ...defaults, ...stored };
  preferences.locale = normalizeLocale(preferences.locale, defaults.locale ?? 'zh-TW');
  if (!['simple', 'advanced'].includes(preferences.sensoryMode)) preferences.sensoryMode = defaults.sensoryMode ?? 'simple';
  if (!SUPPORTED_TIME_ZONES.includes(preferences.timezone)) preferences.timezone = defaults.timezone;
  if (!['g', 'oz'].includes(preferences.weightUnit)) preferences.weightUnit = defaults.weightUnit;
  if (!['C', 'F'].includes(preferences.temperatureUnit)) preferences.temperatureUnit = defaults.temperatureUnit;
  return preferences;
}
