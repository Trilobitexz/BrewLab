export const SUPPORTED_LOCALES = Object.freeze(['zh-TW', 'en-US']);

let activeLocale = 'zh-TW';

export function normalizeLocale(value, fallback = 'zh-TW') {
  return SUPPORTED_LOCALES.includes(value) ? value : fallback;
}

export function getLocale() {
  return activeLocale;
}

export function setActiveLocale(value) {
  activeLocale = normalizeLocale(value);
  return activeLocale;
}
