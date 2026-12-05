import { exportBrewsCsv, exportJsonBackup, parseBackupText } from './data-export.js';
import { escapeHtml } from '../shared/format.js';

export function createDataManagementController({
  document,
  getData,
  getImportOptions,
  getLocalRecords,
  listCloudRecords,
  buildImportPlan,
  restoreBackup,
  importLocalRecords,
  confirmDialog,
  formatBackupDate,
  toast,
  afterRestore = () => {},
  logError = () => {},
  parseBackup = parseBackupText,
  downloadJson = exportJsonBackup,
  downloadCsv = exportBrewsCsv
}) {
  let backupImport = null;
  let bound = false;

  function exportBackup() {
    downloadJson(getData());
    toast('JSON 備份已下載');
  }

  function exportRecordsCsv() {
    downloadCsv(getData().brews);
    toast('沖煮紀錄 CSV 已下載');
  }

  function renderImportOptions() {
    const state = getImportOptions();
    const preview = document.getElementById('demo-preview-note');
    const demoCard = document.getElementById('demo-import-card');
    const localCard = document.getElementById('local-import-card');
    if (preview) preview.hidden = Boolean(state.user) || !state.localDemoPreview;
    if (demoCard) demoCard.hidden = !state.user || !state.canImportDemoData;
    if (localCard) {
      localCard.hidden = !state.user || !state.canImportLocalData;
      const counts = state.localImportPlan?.counts;
      if (counts) {
        const summary = document.getElementById('local-import-summary');
        if (summary) summary.textContent = `準備新增：${counts.beans} 款豆子、${counts.recipes} 組模板、${counts.brews} 筆沖煮、${counts.experiments || 0} 組實驗${counts.settings ? '，以及本機偏好設定' : ''}。${counts.duplicates} 筆重複資料會略過；${counts.rekeyed} 筆 ID 衝突會重新編號並保留資料關聯；${counts.invalid} 筆無效資料會略過。既有雲端資料與偏好不會被覆寫。`;
      }
    }
  }

  function renderBackupPreview(backup, plan, fileName, mode) {
    const preview = document.getElementById('backup-import-preview');
    if (!preview) return;
    const counts = plan.counts;
    const total = counts.beans + counts.recipes + counts.brews + (counts.experiments || 0) + counts.settings;
    const preferences = getData().preferences;
    preview.innerHTML = `<div><strong>備份檢查完成 · ${escapeHtml(fileName)}</strong><p>${backup.exportedAt ? `備份時間 ${escapeHtml(formatBackupDate(backup.exportedAt, preferences.timezone))} · ` : ''}將新增 ${counts.beans} 款豆、${counts.recipes} 組模板、${counts.brews} 筆沖煮、${counts.experiments || 0} 組實驗${counts.settings ? '與偏好設定' : ''}。${counts.duplicates} 筆重複項目略過，${counts.rekeyed} 個識別碼衝突會重新編號，${counts.invalid} 筆無效項目略過。</p><p class="local-import-note">匯入模式：${mode === 'cloud' ? '目前登入帳號的 Firestore' : '此瀏覽器本機資料'}。只新增可匯入內容；現有資料不會被覆寫。已匯入的部分若遇到網路中斷，再次預覽會略過相同項目。</p><div class="backup-preview-actions"><button type="button" class="btn btn-primary" data-backup-action="confirm" ${total ? '' : 'disabled'}>${total ? '確認新增資料' : '沒有可新增項目'}</button><button type="button" class="btn btn-light" data-backup-action="cancel">取消</button></div></div>`;
  }

  async function previewBackup(event) {
    const input = event.target;
    const file = input.files?.[0];
    const preview = document.getElementById('backup-import-preview');
    if (!file || !preview) return;
    backupImport = null;
    preview.hidden = false;
    preview.textContent = '正在檢查備份檔…';
    try {
      if (file.size > 10_000_000) throw new Error('備份檔案大小超過 10 MB，無法安全讀取。');
      const backup = parseBackup(await file.text());
      const { user, hydratedUid, cloudLoadState } = getImportOptions();
      let existing;
      if (user) {
        if (hydratedUid !== user.uid || cloudLoadState !== 'ready') throw new Error('雲端資料尚未完成載入，請載入完成後再還原備份。');
        existing = await listCloudRecords();
      } else {
        existing = getLocalRecords();
      }
      const plan = buildImportPlan(backup.data, existing);
      const mode = user ? 'cloud' : 'local';
      backupImport = { plan, mode };
      renderBackupPreview(backup, plan, file.name, mode);
    } catch (error) {
      backupImport = null;
      preview.innerHTML = `<p class="backup-error">${escapeHtml(error.message || '備份檢查失敗。')}</p><button type="button" class="btn btn-light btn-small" data-backup-action="cancel">關閉</button>`;
    }
  }

  function cancelBackupPreview() {
    backupImport = null;
    const preview = document.getElementById('backup-import-preview');
    const input = document.getElementById('backup-file');
    if (preview) {
      preview.hidden = true;
      preview.replaceChildren();
    }
    if (input) input.value = '';
  }

  async function confirmRestoreBackup() {
    if (!backupImport) return;
    const { plan, mode } = backupImport;
    const button = document.querySelector('#backup-import-preview [data-backup-action="confirm"]');
    if (button) {
      button.disabled = true;
      button.textContent = '正在安全新增…';
    }
    try {
      await restoreBackup({ plan, mode });
      cancelBackupPreview();
      afterRestore();
      toast('備份資料已安全新增；既有紀錄沒有被覆寫');
    } catch (error) {
      if (button) {
        button.disabled = false;
        button.textContent = '重試新增資料';
      }
      toast(`備份還原未完成：${error.message || '請重新檢查連線並預覽'}`);
      logError('BrewLab backup restore failed', error);
    }
  }

  async function importLocalData() {
    const state = getImportOptions();
    const plan = state.localImportPlan;
    if (!state.user || !state.canImportLocalData || state.hydratedUid !== state.user.uid || !plan) return;
    const counts = plan.counts;
    const total = counts.beans + counts.recipes + counts.brews + (counts.experiments || 0) + counts.settings;
    if (!confirmDialog(`將新增 ${total} 筆資料至目前登入的 Firebase 帳號。${counts.duplicates} 筆重複資料會略過，${counts.rekeyed} 個衝突 ID 會重新編號。雲端偏好和已存在資料不會被覆寫；本機資料會保留。確定繼續？`)) return;
    const button = document.querySelector('#local-import-card [data-local-import]');
    if (button) {
      button.disabled = true;
      button.textContent = '正在安全匯入…';
    }
    try {
      await importLocalRecords(plan);
      toast('本機資料已新增至雲端；本機備份仍保留');
    } catch (error) {
      toast(`本機資料匯入未完成；${error.message || '已保留預覽，確認雲端資料後可重試'}`);
      logError('BrewLab local data import failed', error);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = '檢視並匯入';
      }
      renderImportOptions();
    }
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.getElementById('data-export-json')?.addEventListener('click', exportBackup);
    document.getElementById('data-export-csv')?.addEventListener('click', exportRecordsCsv);
    document.getElementById('backup-file')?.addEventListener('change', previewBackup);
    document.getElementById('backup-file-select')?.addEventListener('click', () => document.getElementById('backup-file')?.click());
    document.querySelector('#local-import-card [data-local-import]')?.addEventListener('click', importLocalData);
    document.getElementById('backup-import-preview')?.addEventListener('click', event => {
      const button = event.target.closest('[data-backup-action]');
      if (button?.dataset.backupAction === 'confirm') void confirmRestoreBackup();
      if (button?.dataset.backupAction === 'cancel') cancelBackupPreview();
    });
  }

  return Object.freeze({ bind, renderImportOptions, exportBackup, exportRecordsCsv, previewBackup, confirmRestoreBackup, cancelBackupPreview, importLocalData });
}
