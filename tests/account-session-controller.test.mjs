import assert from 'node:assert/strict';
import test from 'node:test';
import { createAccountSessionController } from '../src/features/account-session-controller.js';

function fixture() {
  const calls = [];
  let user = null;
  let flags = { initialized: false, error: false, loadState: 'signed-out' };
  let button = { disabled: false, textContent: '', isConnected: true };
  const service = {
    async initializeAuth(onUser) { calls.push('initialize'); await onUser(null); return true; },
    async handleUser(nextUser) { user = nextUser; return { status: 'ready' }; },
    async retry() { calls.push('retry'); return {}; },
    async signIn() { calls.push('sign-in'); },
    async signOut() { calls.push('sign-out'); },
    async importStarterData(data) { calls.push(['import', data]); }
  };
  const controller = createAccountSessionController({
    service,
    getCurrentUser: () => user,
    getAuthFlags: () => flags,
    setAuthFlags: (value) => { flags = { ...flags, ...value }; },
    getVolatilePendingCount: () => 0,
    showToast: (message) => calls.push(['toast', message]),
    confirmDialog: () => true,
    onError: (message) => calls.push(['error', message]),
    onReady: () => calls.push('ready'),
    onRender: () => calls.push('render'),
    getDemoImportState: () => ({ user, canImport: true, hydratedUid: user?.uid }),
    getStarterData: () => ({ beans: [{ id: 'b1' }] }),
    updateDemoPrompts: () => calls.push('update-prompts'),
    document: { querySelector: () => button }
  });
  return { controller, calls, getUser: () => user, setUser: (value) => { user = value; }, getFlags: () => flags, getButton: () => button };
}

test('account controller initializes auth once and handles a ready user notification', async () => {
  const { controller, calls, setUser } = fixture();
  await controller.initialize();
  await controller.initialize();
  assert.equal(calls.filter((call) => call === 'initialize').length, 1);
  setUser({ uid: 'user-1' });
  const state = await controller.handleUser({ uid: 'user-1' });
  assert.equal(state.status, 'ready');
  assert.ok(calls.includes('ready'));
});

test('account controller signs in and out through the application service', async () => {
  const { controller, calls, setUser } = fixture();
  await controller.toggleAuth();
  setUser({ uid: 'user-1' });
  await controller.toggleAuth();
  assert.ok(calls.includes('sign-in'));
  assert.ok(calls.includes('sign-out'));
});

test('demo import verifies the hydrated account and restores the button after completion', async () => {
  const { controller, calls, setUser, getButton } = fixture();
  setUser({ uid: 'user-1' });
  await controller.importDemoData();
  assert.equal(calls.find((call) => Array.isArray(call) && call[0] === 'import')[1].beans[0].id, 'b1');
  assert.equal(getButton().disabled, false);
  assert.equal(getButton().textContent, '一鍵匯入範例資料');
  assert.ok(calls.includes('update-prompts'));
});

test('demo import is skipped when the account has not hydrated', async () => {
  const { controller, calls } = fixture();
  await controller.importDemoData();
  assert.equal(calls.some((call) => Array.isArray(call) && call[0] === 'import'), false);
});

test('account controller coordinates loading, hydrated data, rendering and outbox flush through ports', () => {
  const calls = [];
  const controller = createAccountSessionController({
    service: {},
    getCurrentUser: () => ({ uid: 'user-1' }),
    getAuthFlags: () => ({ initialized: true, error: false, loadState: 'ready' }),
    setSessionState: (state) => calls.push(['session', state.status]),
    setLoadingState: () => calls.push('loading-state'),
    clearAccountData: () => calls.push('clear-account'),
    getCloudSyncState: () => ({ pendingWrites: 2 }),
    applyCloudSyncState: (state) => calls.push(['sync', state.pendingWrites]),
    installAccountData: (data) => calls.push(['install', data.beans.length]),
    renderApplication: () => calls.push('render-app'),
    renderSettings: () => calls.push('render-settings'),
    flushOutbox: () => calls.push('flush'),
    updateDemoPrompts: () => calls.push('demo-prompts'),
    resetCloudSyncState: () => calls.push('reset-sync'),
    restoreLocalSnapshot: () => calls.push('restore'),
    onRender: () => calls.push('render-account-status'),
    showToast: () => {},
    onError: () => {}
  });

  controller.applyState({ user: { uid: 'user-1' }, hydratedUid: null, status: 'loading', error: null, localImportPlan: null, canImportLocalData: false, canImportDemoData: false }, { type: 'loading', accountChanged: true });
  controller.applyState({ user: { uid: 'user-1' }, hydratedUid: 'user-1', status: 'ready', error: null, localImportPlan: null, canImportLocalData: false, canImportDemoData: false, data: { beans: [{ id: 'b1' }] } }, { type: 'ready' });
  assert.ok(calls.includes('clear-account'));
  assert.ok(calls.includes('loading-state'));
  assert.ok(calls.includes('render-app'));
  assert.ok(calls.includes('render-settings'));
  assert.ok(calls.includes('demo-prompts'));
  assert.ok(calls.includes('flush'));
  assert.deepEqual(calls.filter((call) => Array.isArray(call) && call[0] === 'sync'), [['sync', 2]]);
});
