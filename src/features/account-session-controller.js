export function createAccountSessionController({
  service,
  getCurrentUser,
  getAuthFlags,
  setAuthFlags,
  getVolatilePendingCount,
  initializeUser,
  showToast,
  confirmDialog,
  onError,
  onReady,
  onRender,
  setSessionState = () => {},
  setLoadingState = () => {},
  clearAccountData = () => {},
  installAccountData = () => {},
  getCloudSyncState = () => ({}),
  applyCloudSyncState = () => {},
  resetCloudSyncState = () => {},
  restoreLocalSnapshot = () => {},
  renderApplication = () => {},
  renderSettings = () => {},
  flushOutbox = () => {},
  formatCloudError = (error) => String(error?.message || ''),
  getDemoImportState,
  getStarterData,
  updateDemoPrompts,
  document
}) {
  let initialized = false;
  let initializing = null;

  function applyState(state, event) {
    setSessionState({
      user: state.user,
      hydratedUid: state.hydratedUid,
      status: state.status,
      error: state.error ? formatCloudError(state.error) : '',
      localImportPlan: state.localImportPlan,
      canImportLocalData: state.canImportLocalData,
      canImportDemoData: state.canImportDemoData
    });
    if (event.type === 'loading') {
      setLoadingState();
      if (event.accountChanged) clearAccountData();
      applyCloudSyncState(getCloudSyncState(state.user.uid));
    }
    if (['ready', 'local-imported', 'demo-imported', 'import-reconciled', 'conflict-resolved'].includes(event.type)) {
      installAccountData(state.data);
      renderApplication();
      renderSettings();
      updateDemoPrompts();
      if (event.type === 'ready') void flushOutbox();
    }
    if (event.type === 'signed-out') {
      resetCloudSyncState();
      if (event.hadUser) restoreLocalSnapshot();
    }
    onRender(getCurrentUser());
    if (event.type === 'error') {
      renderSettings();
      showToast('已登入，但雲端資料載入失敗；請到設定查看原因並重試');
      onError('BrewLab Firebase sync failed', state.error);
    }
  }

  async function handleUser(user, { force = false, notify = true } = {}) {
    const state = await service.handleUser(user, { force });
    if (user && state.status === 'ready' && notify) onReady();
    return state;
  }

  async function initialize() {
    if (initialized) return;
    if (initializing) return initializing;
    initializing = (async () => {
      try {
        const configured = await service.initializeAuth(handleUser, (redirectError) => {
          showToast('Google 導頁登入未完成，請再試一次；若持續失敗，請確認 Firebase 授權網域。');
          onError('BrewLab Google redirect sign-in failed', redirectError);
        });
        setAuthFlags({ initialized: true, error: !configured });
        initialized = true;
        onRender(getCurrentUser());
      } catch (error) {
        setAuthFlags({ initialized: true, error: true });
        initialized = true;
        onRender(null);
        showToast('Firebase 登入服務暫時無法載入');
        onError('BrewLab Firebase Auth failed', error);
      } finally {
        initializing = null;
      }
    })();
    return initializing;
  }

  async function retryCloudLoad(button) {
    const flags = getAuthFlags();
    if (!getCurrentUser() || flags.loadState === 'loading') return;
    if (button) button.disabled = true;
    try {
      await service.retry();
    } finally {
      if (button?.isConnected) button.disabled = getAuthFlags().loadState === 'loading';
    }
  }

  async function toggleAuth() {
    const flags = getAuthFlags();
    if (!flags.initialized && !flags.error) await initialize();
    if (getAuthFlags().error) {
      showToast('Firebase 登入服務尚未就緒');
      return;
    }
    const user = getCurrentUser();
    try {
      if (user) {
        const volatile = getVolatilePendingCount(user.uid);
        if (volatile && !confirmDialog(`${volatile} 筆修改尚未安全寫入瀏覽器儲存空間。若雲端同步失敗，登出後仍需重新登入同一帳號才能重試；建議先保持登入並稍後重試。仍要登出嗎？`)) return;
        await service.signOut();
      } else {
        await service.signIn();
      }
    } catch (error) {
      showToast(error?.code === 'auth/unauthorized-domain' ? '請先將 BrewLab 網站網域加入 Firebase 授權網域' : 'Google 登入失敗，請稍後再試');
      onError('BrewLab sign-in failed', error);
    }
  }

  async function importDemoData() {
    const state = getDemoImportState();
    if (!state.user || !state.canImport || state.hydratedUid !== state.user.uid) return;
    const button = document.querySelector('#demo-import-card button');
    if (button) { button.disabled = true; button.textContent = '正在匯入…'; }
    try {
      await service.importStarterData(getStarterData());
      showToast('範例豆單與沖煮紀錄已匯入雲端');
    } catch (error) {
      showToast('範例匯入未完成；已重新載入雲端資料，請確認後重試');
      onError('BrewLab demo import failed', error);
    } finally {
      if (button) { button.disabled = false; button.textContent = '一鍵匯入範例資料'; }
      updateDemoPrompts();
    }
  }

  return Object.freeze({
    applyState,
    handleUser,
    initialize,
    retryCloudLoad,
    toggleAuth,
    importDemoData,
  });
}
