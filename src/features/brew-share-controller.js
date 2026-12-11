import { translateText } from './i18n.js';

export function createBrewShareController({
  document,
  getBrews,
  getPreferences,
  shareCard,
  notify = () => {},
  logError = () => {}
} = {}) {
  if (!document?.addEventListener || typeof getBrews !== 'function' || typeof getPreferences !== 'function' || typeof shareCard !== 'function') {
    throw new TypeError('Brew share controller requires document, brew data, preferences, and a share service.');
  }

  async function handleClick(event) {
    const button = event.target?.closest?.('[data-share-brew]');
    if (!button) return;
    const brew = getBrews().find((item) => String(item.id) === button.dataset.shareBrew);
    if (!brew) return;

    button.disabled = true;
    try {
      const preferences = getPreferences();
      const result = await shareCard(brew, {
        weightUnit: preferences.weightUnit,
        temperatureUnit: preferences.temperatureUnit
      });
      if (result === 'shared') notify(translateText('風味分享卡已開啟分享'));
      else if (result === 'downloaded') notify(translateText('風味分享卡 PNG 已下載'));
    } catch (error) {
      logError(error);
      notify(translateText('分享卡產生失敗；請確認瀏覽器支援圖片分享或下載'));
    } finally {
      button.disabled = false;
    }
  }

  function bind() {
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }

  return Object.freeze({ bind, handleClick });
}
