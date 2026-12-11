const USER_COLLECTIONS = Object.freeze(['beans', 'recipes', 'brews', 'experiments', 'settings']);
const EMPTY_DATA = Object.freeze({ beans: [], recipes: [], brews: [], experiments: [], settings: [] });

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function withCuratedRecipes(data, initialRecipes) {
  return {
    ...data,
    recipes: [
      ...data.recipes,
      ...initialRecipes.filter((starter) => !data.recipes.some((record) => record.id === starter.id))
    ]
  };
}

export function createAccountSessionService({
  loadRepository,
  loadAuthController,
  syncService,
  buildImportPlan,
  captureLocalSnapshot = () => {},
  getLocalImportData = () => null,
  getInitialData = () => ({}),
  onStateChange = () => {}
}) {
  if (typeof loadRepository !== 'function') throw new TypeError('Account session requires a repository loader.');
  if (!syncService) throw new TypeError('Account session requires a cloud sync service.');
  if (typeof buildImportPlan !== 'function') throw new TypeError('Account session requires an import planner.');

  let generation = 0;
  let repository = null;
  let authController = null;
  let state = {
    user: null,
    status: 'signed-out',
    hydratedUid: null,
    error: null,
    data: clone(EMPTY_DATA),
    localImportPlan: null,
    canImportLocalData: false,
    canImportDemoData: false
  };

  const getSessionContext = () => ({
    user: state.user,
    status: state.status,
    hydratedUid: state.hydratedUid,
    error: state.error,
    localImportPlan: state.localImportPlan ? clone(state.localImportPlan) : null,
    canImportLocalData: state.canImportLocalData,
    canImportDemoData: state.canImportDemoData
  });

  const snapshot = () => ({ ...getSessionContext(), data: clone(state.data) });

  function publish(type, details = {}) {
    onStateChange(snapshot(), { type, ...details });
  }

  function isCurrent(uid, requestGeneration) {
    return generation === requestGeneration && state.user?.uid === uid;
  }

  async function listRecords(targetRepository, userId, collectionNames = USER_COLLECTIONS) {
    const results = await Promise.allSettled(collectionNames.map((name) => targetRepository.listUserRecords(userId, name)));
    const failed = results.flatMap((result, index) => result.status === 'rejected' ? [collectionNames[index]] : []);
    if (failed.length) {
      const cause = results[results.findIndex((result) => result.status === 'rejected')].reason;
      const error = new Error(cause?.message || 'Firebase 讀取失敗', { cause });
      error.code = cause?.code;
      error.failedCollections = failed;
      throw error;
    }
    return Object.fromEntries(collectionNames.map((name, index) => [name, results[index].value]));
  }

  function readyRepository(userId = state.user?.uid) {
    if (!userId || state.user?.uid !== userId || state.status !== 'ready' || state.hydratedUid !== userId || !repository) {
      throw new Error('雲端資料尚未完成載入或帳號狀態已變更。');
    }
    return { userId, repository };
  }

  function createVisibleData(cloudData) {
    const visibleData = syncService.applyPending(state.user.uid, cloudData);
    const initial = getInitialData();
    const plan = buildImportPlan(getLocalImportData(), visibleData, {
      beans: initial.beans ?? [],
      recipes: initial.recipes ?? [],
      brews: initial.brews ?? []
    });
    state.data = withCuratedRecipes(visibleData, initial.recipes ?? []);
    state.localImportPlan = plan;
    state.canImportLocalData = plan.hasChanges;
    state.canImportDemoData = visibleData.beans.length === 0
      && visibleData.recipes.length === 0
      && visibleData.brews.length === 0
      && !plan.hasChanges;
    return visibleData;
  }

  async function refreshData({ requestGeneration = generation, eventType = 'ready' } = {}) {
    const userId = state.user?.uid;
    if (!userId || !repository) throw new Error('目前沒有可載入的 Firebase 帳號。');
    const cloudData = await listRecords(repository, userId);
    if (!isCurrent(userId, requestGeneration)) return snapshot();
    createVisibleData(cloudData);
    state.status = 'ready';
    state.hydratedUid = userId;
    state.error = null;
    publish(eventType);
    return snapshot();
  }

  async function handleUser(user, { force = false } = {}) {
    if (!user) {
      const hadUser = Boolean(state.user);
      generation += 1;
      repository = null;
      state = {
        user: null,
        status: 'signed-out',
        hydratedUid: null,
        error: null,
        data: clone(EMPTY_DATA),
        localImportPlan: null,
        canImportLocalData: false,
        canImportDemoData: false
      };
      publish('signed-out', { hadUser });
      return snapshot();
    }

    if (!force && state.user?.uid === user.uid && state.hydratedUid === user.uid && state.status === 'ready') {
      state.user = user;
      publish('unchanged');
      return snapshot();
    }

    const previousUid = state.user?.uid ?? null;
    const accountChanged = previousUid !== user.uid;
    if (accountChanged) captureLocalSnapshot();
    const requestGeneration = ++generation;
    state = {
      ...state,
      user,
      status: 'loading',
      hydratedUid: null,
      error: null,
      ...(accountChanged ? { data: clone(EMPTY_DATA) } : {}),
      localImportPlan: null,
      canImportLocalData: false,
      canImportDemoData: false
    };
    publish('loading', { accountChanged, previousUid });

    try {
      const loadedRepository = await loadRepository();
      if (!isCurrent(user.uid, requestGeneration)) return snapshot();
      repository = loadedRepository;
      const cloudData = await listRecords(repository, user.uid);
      if (!isCurrent(user.uid, requestGeneration)) return snapshot();
      createVisibleData(cloudData);
      state.status = 'ready';
      state.hydratedUid = user.uid;
      state.error = null;
      publish('ready');
    } catch (error) {
      if (!isCurrent(user.uid, requestGeneration)) return snapshot();
      state.status = 'error';
      state.hydratedUid = null;
      state.error = error;
      publish('error');
    }
    return snapshot();
  }

  async function importLocalData(plan = state.localImportPlan) {
    const { userId, repository: activeRepository } = readyRepository();
    if (!plan) throw new Error('找不到可匯入的資料計畫，請重新預覽。');
    const requestGeneration = generation;
    try {
      await activeRepository.importLocalData(userId, plan);
      if (!isCurrent(userId, requestGeneration)) throw new Error('帳號狀態已變更，請重新載入資料。');
      return await refreshData({ requestGeneration, eventType: 'local-imported' });
    } catch (error) {
      if (isCurrent(userId, requestGeneration)) {
        try { await refreshData({ requestGeneration, eventType: 'import-reconciled' }); } catch {}
      }
      throw error;
    }
  }

  async function importStarterData(groups) {
    const { userId, repository: activeRepository } = readyRepository();
    const requestGeneration = generation;
    try {
      await activeRepository.importStarterData(userId, groups);
    } catch (error) {
      try { await refreshData({ requestGeneration, eventType: 'import-reconciled' }); } catch {}
      throw error;
    }
    if (!isCurrent(userId, requestGeneration)) throw new Error('帳號狀態已變更，請重新載入資料。');
    return refreshData({ requestGeneration, eventType: 'demo-imported' });
  }

  async function listCloudRecords(collectionNames = USER_COLLECTIONS) {
    const { userId, repository: activeRepository } = readyRepository();
    return listRecords(activeRepository, userId, collectionNames);
  }

  async function flush() {
    if (!state.user || !repository || state.hydratedUid !== state.user.uid) return null;
    const userId = state.user.uid;
    return syncService.flush(userId, repository, () => state.user?.uid === userId && state.hydratedUid === userId);
  }

  async function enqueue(type, collectionName, recordId, record) {
    const { userId, repository: activeRepository } = readyRepository();
    const normalizedRecordId = collectionName === 'settings' ? 'preferences' : String(recordId);
    const baseRevision = activeRepository.getUserRecordRevision?.(userId, collectionName, normalizedRecordId);
    const queued = syncService.enqueue(userId, {
      type,
      collection: collectionName,
      recordId: normalizedRecordId,
      ...(baseRevision !== undefined ? { baseRevision } : {}),
      ...(type === 'upsert' ? { record } : {})
    });
    return { queued, state: await flush() };
  }

  async function resolveCloudConflict(collectionName, recordId, resolution) {
    const { userId, repository: activeRepository } = readyRepository();
    const resolved = syncService.resolveConflict(userId, collectionName, String(recordId), resolution);
    if (!resolved) return false;
    if (resolution === 'use-cloud') {
      await refreshData({ eventType: 'conflict-resolved' });
      return true;
    }
    await syncService.flush(userId, activeRepository, () => state.user?.uid === userId && state.hydratedUid === userId);
    return true;
  }

  async function retry() {
    if (!state.user || state.status === 'loading') return snapshot();
    return handleUser(state.user, { force: true });
  }

  async function initializeAuth(onUserChange, onRedirectError = () => {}) {
    if (authController) {
      if (authController.redirectError) onRedirectError(authController.redirectError);
      return authController.configured;
    }
    if (typeof loadAuthController !== 'function') return false;
    const authModule = await loadAuthController();
    authController = authModule.createAuthController(onUserChange);
    await authController.ready;
    if (authController.redirectError) onRedirectError(authController.redirectError);
    return authController.configured;
  }

  async function signIn() {
    if (!authController?.configured) throw new Error('Firebase 登入服務尚未就緒。');
    return authController.signIn();
  }

  async function signOut() {
    if (!authController?.configured) throw new Error('Firebase 登入服務尚未就緒。');
    return authController.signOut();
  }

  return Object.freeze({
    handleUser,
    importLocalData,
    importStarterData,
    initializeAuth,
    signIn,
    signOut,
    listCloudRecords,
    flush,
    resolveCloudConflict,
    enqueueUpsert: (collectionName, record) => enqueue('upsert', collectionName, record.id, record),
    enqueueDelete: (collectionName, recordId) => enqueue('delete', collectionName, recordId),
    retry,
    getState: snapshot,
    getSessionContext
  });
}
