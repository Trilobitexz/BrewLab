import { escapeHtml } from '../shared/format.js';

export function createAccountStatusController({
  document,
  getState,
  retryCloudLoad,
  flushCloudOutbox,
  resolveCloudConflict = async () => false,
  confirmDialog = () => false,
  showToast = () => {},
  formatDate,
  formatTime
}) {
  let bound = false;

  function renderConnectivity(state) {
    const banner = document.getElementById('offline-banner');
    if (!banner) return;
    const cloudError = Boolean(state.user && state.cloudLoadState === 'error');
    const cloudLoading = Boolean(state.user && state.cloudLoadState === 'loading');
    const queued = state.pendingCount || 0;
    const volatile = state.volatilePendingCount || 0;
    const conflictCount = state.cloudConflictCount || 0;
    banner.hidden = Boolean(state.online) && !cloudError && !cloudLoading && !queued;
    banner.textContent = cloudError
      ? '雖然已登入，但雲端資料尚未載入；目前無法安全保存修改。請前往設定查看原因並重新載入。'
      : cloudLoading
        ? '已登入，正在安全載入帳號資料；載入完成前，總覽與清單可能尚未顯示。'
        : conflictCount
          ? `有 ${conflictCount} 筆資料在其他裝置更新；本機修改已保留，請前往設定選擇要採用的版本。`
          : volatile
            ? `瀏覽器儲存空間無法使用：${volatile} 筆修改暫存在目前分頁。請保持頁面開啟並立即匯出備份。`
            : queued && !state.online
              ? `目前離線：${queued} 筆修改已保存在此裝置，連線後會自動同步。可先匯出備份。`
              : queued
                ? `有 ${queued} 筆修改保存在此裝置等待同步；可在設定中重試。`
                : state.user
                  ? '目前已連線，雲端資料會在確認登入後同步。'
                  : '目前離線：本機資料可繼續記錄；Google 登入與雲端同步需要網路。';
  }

  function ensureRetryButton() {
    let button = document.querySelector('[data-retry-cloud]');
    if (button) return button;
    const card = document.querySelector('.data-mode-card');
    if (!card) return null;
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-light sync-retry-button';
    button.dataset.retryCloud = '';
    button.textContent = '重新載入雲端資料';
    button.hidden = true;
    card.append(button);
    return button;
  }

  function renderConflicts(state) {
    const host = document.getElementById('sync-conflicts');
    if (!host) return;
    const labels = { beans: '豆款', recipes: '沖煮模板', brews: '沖煮紀錄', experiments: '沖煮實驗', settings: '偏好設定' };
    const conflicts = state.cloudConflicts ?? [];
    host.hidden = conflicts.length === 0;
    host.innerHTML = conflicts.map((conflict) => {
      const recordLabel = escapeHtml(conflict.label || conflict.recordId);
      const recordId = escapeHtml(conflict.recordId);
      const collection = escapeHtml(conflict.collection);
      const title = conflict.operationType === 'delete'
        ? `刪除${labels[conflict.collection] ?? '資料'}「${recordLabel}」`
        : `${labels[conflict.collection] ?? '資料'}「${recordLabel}」`;
      return `<article class="sync-conflict" role="group" aria-label="同步衝突：${title}">
        <div class="sync-conflict-copy"><strong>${title}</strong><p>${conflict.remoteDeleted ? '雲端版本已刪除' : '雲端已有較新的版本'}；本機修改仍保存在待同步佇列。</p></div>
        <div class="sync-conflict-actions">
          <button class="btn btn-light" type="button" data-cloud-conflict-action="keep-local" data-cloud-conflict-collection="${collection}" data-cloud-conflict-id="${recordId}">保留此裝置版本</button>
          <button class="btn btn-secondary" type="button" data-cloud-conflict-action="use-cloud" data-cloud-conflict-collection="${collection}" data-cloud-conflict-id="${recordId}">採用雲端版本</button>
        </div>
      </article>`;
    }).join('');
  }

  function render() {
    const state = getState();
    const user = state.user;
    const button = document.getElementById('auth-button');
    const buttonLabel = button?.querySelector('.auth-button-label');
    const avatar = document.getElementById('auth-avatar');
    const title = document.getElementById('data-mode-title');
    const description = document.getElementById('data-mode-description');
    const queued = state.pendingCount || 0;
    const conflictCount = state.cloudConflictCount || 0;
    const retryButton = ensureRetryButton();

    if (button) {
      button.disabled = Boolean(state.authInitError);
      const label = user ? '登出同步' : '使用 Google 登入';
      if (buttonLabel) buttonLabel.textContent = label;
      else button.textContent = label;
      button.setAttribute('aria-label', label);
    }
    if (avatar) {
      const name = user?.displayName?.trim() || '';
      avatar.textContent = name ? name[0].toUpperCase() : 'B';
      avatar.title = user?.email || '本機資料';
    }
    if (title) {
      title.textContent = !user
        ? '本機儲存'
        : state.cloudLoadState === 'loading'
          ? '正在載入雲端資料…'
          : state.cloudLoadState === 'error'
            ? '雲端資料載入失敗'
            : conflictCount
              ? '需要處理同步衝突'
              : state.cloudWriteError
                ? '同步待處理'
                : queued
                  ? '有修改等待同步'
                  : state.cloudWritePending
                    ? '正在同步修改…'
                    : 'Firebase 雲端同步';
    }
    if (description) {
      description.setAttribute('aria-live', 'polite');
      description.textContent = !user
        ? '目前保存在這個瀏覽器；登入 Google 帳號後才能跨裝置同步。'
        : state.cloudLoadState === 'loading'
          ? '已登入，正在安全載入帳號資料。'
          : state.cloudLoadState === 'error'
            ? state.cloudLoadError
            : conflictCount
              ? `${state.cloudWriteError || '偵測到另一裝置已更新這筆資料。'}請在下方比較後選擇版本；選擇本機版本會更新雲端，選擇雲端版本會丟棄這筆本機待同步修改。`
              : state.cloudWriteError
                ? `${state.cloudWriteError}${state.volatilePendingCount ? '資料僅暫存在目前分頁；請保持頁面開啟並立即匯出備份。' : state.cloudPersistenceWarning ? '雲端寫入已確認，請重試清理本機佇列。' : '待同步資料已保存在此裝置的帳號專屬佇列，可稍後重試。'}`
                : queued
                  ? `${queued} 筆修改已保存在此裝置，待同步至目前登入帳號。恢復網路後會自動重試。`
                  : state.cloudWritePending
                    ? '修改送出中，請稍候再離開。'
                    : `已載入此帳號的豆款、模板、沖煮紀錄、實驗與偏好。${state.lastCloudWriteAt ? `最後確認寫入 ${formatDate(state.lastCloudWriteAt, state.timezone)} ${formatTime(state.lastCloudWriteAt, state.timezone)}。` : '尚無本工作階段的寫入。'}`;
    }
    if (retryButton) {
      retryButton.hidden = !user || (state.cloudLoadState !== 'error' && !queued);
      retryButton.disabled = state.cloudLoadState === 'loading' || Boolean(state.cloudWritePending);
      retryButton.textContent = state.cloudLoadState === 'loading'
        ? '正在載入…'
        : state.cloudLoadState === 'error'
          ? '重新載入雲端資料'
          : queued
            ? conflictCount ? `重試其他同步（${queued}）` : `重試同步（${queued}）`
            : '重新同步';
    }
    renderConflicts(state);
    renderConnectivity(state);
  }

  async function resolveConflict(button) {
    const keepLocal = button.dataset.cloudConflictAction === 'keep-local';
    const message = keepLocal
      ? '將以此裝置保留的修改更新雲端版本。若雲端內容有需要保留的資料，請先選「採用雲端版本」。確定繼續？'
      : '將丟棄此裝置這筆尚未同步的修改，並重新載入雲端版本。其他待同步資料不受影響。確定繼續？';
    if (!confirmDialog(message)) return;
    button.disabled = true;
    try {
      const resolved = await resolveCloudConflict(
        button.dataset.cloudConflictCollection,
        button.dataset.cloudConflictId,
        keepLocal ? 'keep-local' : 'use-cloud'
      );
      if (!resolved) throw new Error('這筆衝突已變更，請重新檢查同步狀態。');
      showToast(keepLocal ? '已保留此裝置版本並重試同步' : '已採用雲端版本');
    } catch (error) {
      showToast(`同步衝突處理失敗：${error?.message || '請檢查連線後重試'}`);
    } finally {
      render();
    }
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener('click', event => {
      const button = event.target.closest('[data-retry-cloud]');
      if (button) {
        if (getState().cloudLoadState === 'error') void retryCloudLoad(button);
        else void flushCloudOutbox();
        return;
      }
      const conflictButton = event.target.closest('[data-cloud-conflict-action]');
      if (conflictButton) void resolveConflict(conflictButton);
    });
  }

  return Object.freeze({ bind, render, renderConnectivity: () => renderConnectivity(getState()) });
}
