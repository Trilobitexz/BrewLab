const SHELL_CACHE = 'brewlab-shell-v0.21.6';
const SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './coffee-bean.svg',
  './coffee-bean.jpg',
  './src/styles.css',
  './src/features/brew-lab.css',
  './src/features/dashboard.css',
  './src/theme.css',
  './src/features/theme-controller.js',
  './src/features/scroll-reveal.js',
  './src/app.js',
  './src/features/app-shell-controller.js',
  './src/features/brew-share-controller.js',
  './src/features/cloud-edit-guard.js',
  './src/features/modal-controller.js',
  './src/application/cloud-sync-service.mjs',
  './src/application/application-state-coordinator.mjs',
  './src/application/cloud-record-coordinator.mjs',
  './src/application/account-session-service.mjs',
  './src/application/update-bean.mjs',
  './src/application/catalog-service.mjs',
  './src/application/brew-record-service.mjs',
  './src/application/brew-experiment-service.mjs',
  './src/domain/brew-record.mjs',
  './src/domain/brew-experiment.mjs',
  './src/domain/data-contract.mjs',
  './src/domain/domain-error.mjs',
  './src/shared/format.js',
  './src/shared/date-time.js',
  './src/shared/business-error-message.js',
  './src/shared/duration.js',
  './src/shared/units.js',
  './src/shared/preferences.js',
  './src/shared/locale.js',
  './src/features/i18n.js',
  './src/infrastructure/browser/local-data-repository.js',
  './src/core/brew-defaults.js',
  './src/core/cloud-outbox.mjs',
  './src/core/cloud-revision.mjs',
  './src/core/firebase-config.js',
  './src/core/firebase-emulator-mode.mjs',
  './src/core/local-import.mjs',
  './src/core/recipe-library.mjs',
  './src/data/demo-data.js',
  './src/data/coffee-knowledge.js',
  './src/data/locales/en-US.js',
  './src/data/locales/knowledge-en-US.js',
  './src/data/locales/en-US-runtime.js',
  './src/data/locales/en-US-recipes.js',
  './src/data/locales/en-US-feature-copy.js',
  './src/data/locales/en-US-guidance.js',
  './src/features/accessibility.js',
  './src/features/brew-insights.js',
  './src/features/brew-activity-chart.js',
  './src/features/flavor-analysis.js',
  './src/features/sensory-descriptor-picker.js',
  './src/features/brew-experiments.js',
  './src/features/experiment-variable-options.js',
  './src/features/catalog-view.js',
  './src/features/bean-catalog-view.js',
  './src/features/recipe-catalog-view.js',
  './src/features/recipe-localization.js',
  './src/features/brew-form-view.js',
  './src/features/duration-field-view.js',
  './src/features/brew-history-view.js',
  './src/features/brew-history-controller.js',
  './src/features/brew-detail-view.js',
  './src/features/brew-comparison.js',
  './src/features/brew-timer.js',
  './src/features/bodum-grinder-dial.js',
  './src/features/grinder-adaptation.js',
  './src/features/brew-simulator.js',
  './src/features/data-export.js',
  './src/features/flavor-share-card.js',
  './src/features/knowledge-controller.js',
  './src/features/knowledge-view.js',
  './src/features/catalog-controller.js',
  './src/features/bean-catalog-controller.js',
  './src/features/recipe-catalog-controller.js',
  './src/features/dashboard-controller.js',
  './src/features/settings-controller.js',
  './src/features/account-status-controller.js',
  './src/features/account-session-controller.js',
  './src/features/data-management-controller.js',
  './src/features/brew-record-controller.js',
  './src/features/brew-experiment-controller.js',
  './src/features/auth/auth-controller.js',
  './src/infrastructure/firebase/auth-service.js',
  './src/infrastructure/firebase/client.js',
  './src/infrastructure/firebase/user-data-repository.js'
];

const shellPaths = new Set(SHELL_FILES.map((file) => new URL(file, self.registration.scope).pathname));
const appBasePath = new URL('./', self.registration.scope).pathname;
const indexUrl = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('brewlab-shell-') && key !== SHELL_CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(appBasePath)) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const cached = await caches.match(indexUrl);
      return cached ?? new Response('BrewLab 離線頁面尚未快取，請連線後重新開啟。', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }));
    return;
  }

  if (!shellPaths.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      return new Response('BrewLab 離線資源尚未快取，請連線後重新開啟。', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
