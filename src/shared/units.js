const GRAMS_PER_OUNCE = 28.349523125;

function compactNumber(value, digits) {
  const rounded = Number(Number(value).toFixed(digits));
  return Number.isFinite(rounded) ? String(rounded) : '';
}

export function toWeightInput(grams, unit = 'g') {
  const value = Number(grams);
  if (!Number.isFinite(value)) return '';
  return compactNumber(unit === 'oz' ? value / GRAMS_PER_OUNCE : value, unit === 'oz' ? 3 : 1);
}

export function fromWeightInput(value, unit = 'g') {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  const grams = unit === 'oz' ? number * GRAMS_PER_OUNCE : number;
  return Number(grams.toFixed(2));
}

export function toTemperatureInput(celsius, unit = 'C') {
  const value = Number(celsius);
  if (!Number.isFinite(value)) return '';
  return compactNumber(unit === 'F' ? value * 9 / 5 + 32 : value, 1);
}

export function fromTemperatureInput(value, unit = 'C') {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  const celsius = unit === 'F' ? (number - 32) * 5 / 9 : number;
  return Number(celsius.toFixed(2));
}

export function formatWeight(grams, unit = 'g') {
  const value = toWeightInput(grams, unit);
  return `${value || '0'} ${unit}`;
}

export function formatTemperature(celsius, unit = 'C') {
  const value = toTemperatureInput(celsius, unit);
  return `${value || '0'} °${unit}`;
}

export function weightInputStep(unit = 'g', precision = 'dose') {
  if (unit === 'oz') return '0.001';
  return precision === 'water' ? '1' : '0.1';
}

export function temperatureInputBounds(unit = 'C') {
  return unit === 'F'
    ? { min: '122', max: '212', step: '0.1' }
    : { min: '50', max: '100', step: '0.1' };
}
