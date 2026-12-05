export function createAccountStatusController({ document, getState, retryCloudLoad, flushCloudOutbox, formatDate, formatTime }) {
  let bound = false;

  function renderConnectivity(state) {
    const banner = document.getElementById('offline-banner');
    if (!banner) return;
    const cloudError = Boolean(state.user && state.cloudLoadState === 'error');
    const cloudLoading = Boolean(state.user && state.cloudLoadState === 'loading');
    const queued = state.pendingCount || 0;
    const volatile = state.volatilePendingCount || 0;
    banner.hidden = Boolean(state.online) && !cloudError && !cloudLoading && !queued;
    banner.textContent = cloudError
      ? '雖然已登入，但雲端資料尚未載入；目前無法安全保存修改。請前往設定查看原因並重新載入。'
      : cloudLoading
        ? '已登入，正在安全載入帳號資料；載入完成前，總覽與清單可能尚未顯示。'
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

  function render() {
    const state = getState();
    const user = state.user;
    const button = document.getElementById('auth-button');
    const avatar = document.getElementById('auth-avatar');
    const title = document.getElementById('data-mode-title');
    const description = document.getElementById('data-mode-description');
    const queued = state.pendingCount || 0;
    const retryButton = ensureRetryButton();

    if (button) {
      button.disabled = Boolean(state.authInitError);
      button.textContent = user ? '登出同步' : '使用 Google 登入';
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
            ? `重試同步（${queued}）`
            : '重新同步';
    }
    renderConnectivity(state);
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener('click', event => {
      const button = event.target.closest('[data-retry-cloud]');
      if (!button) return;
      if (getState().cloudLoadState === 'error') void retryCloudLoad(button);
      else void flushCloudOutbox();
    });
  }

  return Object.freeze({ bind, render, renderConnectivity: () => renderConnectivity(getState()) });
}
