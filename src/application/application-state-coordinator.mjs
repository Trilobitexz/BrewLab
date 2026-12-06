const COLLECTIONS = ['beans', 'recipes', 'brews', 'experiments'];
const SNAPSHOT_FIELDS = [...COLLECTIONS, 'preferences', 'localDemoPreview'];

function cloneSerializable(value) {
  return JSON.parse(JSON.stringify(value));
}

function collectionValues(source) {
  return Object.fromEntries(COLLECTIONS.map((name) => [name, source[name]]));
}

export function createApplicationStateCoordinator(initialState = {}) {
  const state = {
    beans: Array.isArray(initialState.beans) ? initialState.beans : [],
    recipes: Array.isArray(initialState.recipes) ? initialState.recipes : [],
    brews: Array.isArray(initialState.brews) ? initialState.brews : [],
    experiments: Array.isArray(initialState.experiments) ? initialState.experiments : [],
    preferences: initialState.preferences ?? null,
    ratingValue: initialState.ratingValue ?? 5,
    localDemoPreview: initialState.localDemoPreview ?? false
  };
  let localSnapshot = null;

  const coordinator = {
    getCollections() {
      return collectionValues(state);
    },

    getData() {
      return { ...collectionValues(state), preferences: state.preferences };
    },

    captureLocalSnapshot(localImportData) {
      if (localSnapshot) return;
      localSnapshot = {
        ...cloneSerializable(Object.fromEntries(SNAPSHOT_FIELDS.map((field) => [field, state[field]]))),
        localImportData: cloneSerializable(localImportData)
      };
    },

    getLocalImportData(fallback) {
      return localSnapshot?.localImportData ?? fallback;
    },

    restoreLocalSnapshot(normalizePreferences) {
      if (!localSnapshot) return false;
      for (const field of COLLECTIONS) state[field] = localSnapshot[field];
      state.preferences = normalizePreferences(localSnapshot.preferences);
      state.localDemoPreview = localSnapshot.localDemoPreview;
      localSnapshot = null;
      return true;
    },

    mergeLocalImportPlan(plan, normalizePreferences) {
      for (const field of COLLECTIONS) state[field] = [...state[field], ...(plan[field] ?? [])];
      if (plan.preferences) state.preferences = normalizePreferences(plan.preferences);
    },

    clearAccountData(normalizePreferences) {
      for (const field of COLLECTIONS) state[field] = [];
      state.preferences = normalizePreferences(null);
    },

    installAccountData(data, normalizePreferences) {
      for (const field of COLLECTIONS) state[field] = data[field] ?? [];
      state.preferences = normalizePreferences(data.settings?.[0]);
    }
  };

  for (const field of [...SNAPSHOT_FIELDS, 'ratingValue']) {
    Object.defineProperty(coordinator, field, {
      enumerable: true,
      get: () => state[field],
      set: (value) => { state[field] = value; }
    });
  }

  return coordinator;
}
