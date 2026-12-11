import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizePreferences, SUPPORTED_TIME_ZONES } from '../src/shared/preferences.js';
import { fromTemperatureInput, fromWeightInput, toTemperatureInput, toWeightInput } from '../src/shared/units.js';

const defaults = { locale: 'zh-TW', timezone: 'Asia/Taipei', weightUnit: 'g', temperatureUnit: 'C', dose: 15, water: 240, temp: 92 };

test('supported preferences retain selectable time zones and display units', () => {
  const preferences = normalizePreferences({ timezone: 'America/New_York', weightUnit: 'oz', temperatureUnit: 'F' }, defaults);
  assert.equal(preferences.timezone, 'America/New_York');
  assert.equal(preferences.weightUnit, 'oz');
  assert.equal(preferences.temperatureUnit, 'F');
  assert.equal(preferences.dose, 15);
  assert.equal(SUPPORTED_TIME_ZONES.includes(preferences.timezone), true);
});

test('unsupported and malformed preference values fall back to safe defaults', () => {
  const preferences = normalizePreferences({ timezone: 'Mars/Olympus', weightUnit: 'lb', temperatureUnit: 'K', locale: 'fr-FR', sensoryMode: 'unrecognized' }, defaults);
  assert.equal(preferences.timezone, 'Asia/Taipei');
  assert.equal(preferences.weightUnit, 'g');
  assert.equal(preferences.temperatureUnit, 'C');
  assert.equal(preferences.locale, 'zh-TW');
  assert.equal(preferences.sensoryMode, 'simple');
  assert.equal(normalizePreferences(null, defaults).dose, 15);
});

test('supported interface languages persist and unsupported languages fall back safely', () => {
  assert.equal(normalizePreferences({ locale: 'en-US' }, defaults).locale, 'en-US');
  assert.equal(normalizePreferences({ locale: 'fr-FR' }, defaults).locale, 'zh-TW');
});

test('sensory mode preference accepts only simple or advanced and defaults for older records', () => {
  assert.equal(normalizePreferences({ sensoryMode: 'advanced' }, defaults).sensoryMode, 'advanced');
  assert.equal(normalizePreferences({}, defaults).sensoryMode, 'simple');
});

test('weight and temperature preference conversions round-trip canonical values', () => {
  assert.ok(Math.abs(fromWeightInput(toWeightInput(15, 'oz'), 'oz') - 15) < 0.02);
  assert.ok(Math.abs(fromWeightInput(toWeightInput(240, 'oz'), 'oz') - 240) < 0.02);
  assert.equal(fromTemperatureInput(toTemperatureInput(92, 'F'), 'F'), 92);
});
