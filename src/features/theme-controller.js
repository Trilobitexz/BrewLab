export const THEME_STORAGE_KEY = 'brewlab-theme';
export const THEME_MODES = Object.freeze(['system', 'light', 'dark']);

export function normalizeThemePreference(value) {
  return THEME_MODES.includes(value) ? value : 'system';
}

export function resolveTheme(preference, systemPrefersDark = false) {
  const mode = normalizeThemePreference(preference);
  return mode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : mode;
}

export function readThemePreference(storage) {
  try {
    return normalizeThemePreference(storage?.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'system';
  }
}

export function createThemeController({ document, window, storage }) {
  const root = document?.documentElement;
  if (!root) return () => {};

  let preference = readThemePreference(storage);
  const mediaQuery = typeof window?.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
  const radios = [...(document.querySelectorAll?.('input[name="theme-mode"]') || [])];
  const status = document.getElementById?.('theme-mode-status');
  const themeColor = document.querySelector?.('meta[name="theme-color"]');

  const render = () => {
    const theme = resolveTheme(preference, Boolean(mediaQuery?.matches));
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    if (themeColor) themeColor.content = theme === 'dark' ? '#201e1a' : '#f7f4ed';
    radios.forEach((radio) => { radio.checked = radio.value === preference; });
    if (status) {
      const labels = { system: '跟隨裝置', light: '溫潤紙張', dark: '深焙炭黑' };
      status.textContent = preference === 'system'
        ? `目前外觀：${labels.system}（${theme === 'dark' ? '深色' : '淺色'}）`
        : `目前外觀：${labels[preference]}`;
    }
  };

  const onChange = (event) => {
    const target = event.target;
    if (target?.name !== 'theme-mode' || !target.checked) return;
    preference = normalizeThemePreference(target.value);
    try { storage?.setItem(THEME_STORAGE_KEY, preference); } catch {}
    render();
  };
  const onSystemChange = () => { if (preference === 'system') render(); };
  const onStorage = (event) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    preference = normalizeThemePreference(event.newValue);
    render();
  };

  document.addEventListener?.('change', onChange);
  mediaQuery?.addEventListener?.('change', onSystemChange);
  window?.addEventListener?.('storage', onStorage);
  render();

  return () => {
    document.removeEventListener?.('change', onChange);
    mediaQuery?.removeEventListener?.('change', onSystemChange);
    window?.removeEventListener?.('storage', onStorage);
  };
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  let storage = null;
  try { storage = window.localStorage; } catch {}
  createThemeController({ document, window, storage });
}
