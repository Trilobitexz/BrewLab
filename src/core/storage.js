const PREFIX = 'brewlab-';

export function loadValue(key, fallback) {
  try {
    const saved = localStorage.getItem(PREFIX + key);
    return saved === null ? fallback : JSON.parse(saved);
  } catch {
    return fallback;
  }
}

export function saveValue(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}