export function createCloudRecordCoordinator({
  accountSessionService,
  onStateChange = () => {},
  notify = () => {}
} = {}) {
  if (!accountSessionService?.getSessionContext || !accountSessionService?.enqueueUpsert || !accountSessionService?.enqueueDelete || !accountSessionService?.flush) {
    throw new TypeError('Cloud record coordinator requires an account session service.');
  }

  async function syncRecord(collectionName, record) {
    const session = accountSessionService.getSessionContext();
    if (!session.user || session.hydratedUid !== session.user.uid) return null;

    const result = await accountSessionService.enqueueUpsert(collectionName, record);
    onStateChange();
    if (result.state?.error) {
      notify(result.queued.durable
        ? '雲端同步暫時失敗；修改已保存在此裝置，可稍後重試'
        : '儲存空間不可用；資料暫存在此分頁，請保持頁面並匯出備份');
    }
    return result;
  }

  async function deleteRecord(collectionName, recordId) {
    const session = accountSessionService.getSessionContext();
    if (!session.user || session.hydratedUid !== session.user.uid) return null;

    const result = await accountSessionService.enqueueDelete(collectionName, recordId);
    onStateChange();
    if (result.state?.error) {
      notify(result.state.volatilePendingCount
        ? '刪除暫存在此分頁；請保持頁面並匯出備份'
        : '刪除已保存在此裝置，雲端稍後重試');
    }
    return result;
  }

  return Object.freeze({
    syncRecord,
    deleteRecord,
    flush: () => accountSessionService.flush()
  });
}
