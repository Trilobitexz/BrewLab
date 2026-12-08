import { renderBrewActivityChart } from './brew-activity-chart.js';
import { escapeHtml } from '../shared/format.js';

export function createDashboardController({
  document,
  getBrews,
  getBeans,
  getRecipes,
  getPreferences,
  formatWeight,
  formatTemperature,
  formatDuration,
  formatDate,
  openBrewDetails,
  isCloudLoading = () => false,
  afterRender = () => {},
  renderActivityChart = renderBrewActivityChart
}) {
  let bound = false;

  function render() {
    const brews = getBrews();
    const beans = getBeans();
    const recipes = getRecipes();
    const preferences = getPreferences();
    const chart = document.getElementById('brew-activity-chart');
    const stats = document.getElementById('stats');
    const recentList = document.getElementById('recent-list');
    const miniRecipes = document.getElementById('mini-recipes');

    if (isCloudLoading()) {
      if (chart) chart.innerHTML = '<div class="empty dashboard-loading">正在載入雲端沖煮紀錄…</div>';
      if (stats) stats.innerHTML = '<div class="empty dashboard-loading">正在安全載入帳號資料，完成後會顯示總覽。</div>';
      if (recentList) recentList.innerHTML = '<div class="empty">正在載入沖煮紀錄…</div>';
      if (miniRecipes) miniRecipes.innerHTML = '<div class="empty">正在載入沖煮模板…</div>';
      afterRender();
      return;
    }

    if (chart) chart.innerHTML = renderActivityChart(brews, { timeZone: preferences.timezone });

    const average = brews.length
      ? (brews.reduce((total, brew) => total + (Number(brew.rating) || 0), 0) / brews.length).toFixed(1)
      : '—';
    const activeBeans = beans.filter(bean => !bean.archivedAt);
    if (stats) {
      stats.innerHTML = `<div class="stat"><div class="stat-top">累積沖煮<span class="stat-icon">◷</span></div><div class="stat-value">${brews.length}<small style="font-size:12px;font-weight:500"> 杯</small></div><div class="stat-note">每杯都是新的風味筆記</div></div><div class="stat"><div class="stat-top">個人喜好平均<span class="stat-icon">☆</span></div><div class="stat-value">${average}<small style="font-size:12px;font-weight:500"> / 5</small></div><div class="stat-note">依你自己的喜好評分</div></div><button class="stat stat-link" type="button" data-navigate-page="beans" aria-label="豆款收藏，${activeBeans.length} 款，前往咖啡豆"><span class="stat-top">豆款收藏<span class="stat-icon">◉</span></span><span class="stat-value">${activeBeans.length}<small style="font-size:12px;font-weight:500"> 款</small></span><span class="stat-note">每一款都有自己的風味　→ 查看豆款</span></button><button class="stat stat-link" type="button" data-navigate-page="recipes" aria-label="沖煮模板，${recipes.length} 組，前往模板"><span class="stat-top">沖煮模板<span class="stat-icon">▤</span></span><span class="stat-value">${recipes.length}<small style="font-size:12px;font-weight:500"> 組</small></span><span class="stat-note">一鍵套用熟悉參數　→ 查看模板</span></button>`;
    }

    if (recentList) {
      recentList.innerHTML = brews.slice()
        .sort((first, second) => new Date(second.date) - new Date(first.date))
        .slice(0, 4)
        .map(brew => `<div class="brew-item" data-brew-id="${escapeHtml(brew.id)}" tabindex="0" role="button" aria-label="查看 ${escapeHtml(brew.beanName)} 沖煮詳情"><div class="bean-avatar">☕</div><div><div class="brew-title">${escapeHtml(brew.beanName)}</div><div class="brew-meta">${formatDate(brew.date, preferences.timezone)}　·　${escapeHtml(brew.dripper)}　·　${formatWeight(brew.dose, preferences.weightUnit)} / ${formatWeight(brew.water, preferences.weightUnit)}　·　${formatDuration(brew.time)}</div></div><div class="brew-rating">★ ${Number(brew.rating || 0).toFixed(1)}</div></div>`)
        .join('') || '<div class="empty">還沒有沖煮紀錄，開始記下第一杯吧。</div>';
    }

    if (miniRecipes) {
      miniRecipes.innerHTML = recipes.slice(0, 3)
        .map(recipe => `<div class="template-row"><div><div class="template-name">${escapeHtml(recipe.name)}</div><div class="template-detail">${formatWeight(recipe.dose, preferences.weightUnit)} · ${formatTemperature(recipe.temp, preferences.temperatureUnit)} · ${escapeHtml(recipe.dripper)}</div></div><button class="btn btn-quiet btn-small" data-brewlab-action="apply-recipe" data-record-id="${escapeHtml(recipe.id)}">套用</button></div>`)
        .join('') || '<div class="empty">建立你的第一個模板。</div>';
    }

    afterRender();
  }

  function bind() {
    if (bound) return;
    bound = true;
    const recentList = document.getElementById('recent-list');
    const chart = document.getElementById('brew-activity-chart');
    if (recentList) {
      recentList.addEventListener('click', event => {
        const item = event.target.closest('[data-brew-id]');
        if (item) openBrewDetails(item.dataset.brewId);
      });
      recentList.addEventListener('keydown', event => {
        const item = event.target.closest('[data-brew-id]');
        if (item && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          openBrewDetails(item.dataset.brewId);
        }
      });
    }
    const selectActivityDay = event => {
      const item = event.target.closest('[data-activity-date]');
      if (!item || !chart.contains(item)) return;
      const detail = chart.querySelector('[data-activity-detail]');
      if (!detail) return;
      const today = item.dataset.activityToday === 'true' ? '・今天' : '';
      detail.textContent = `${item.dataset.activityLabel}${today}：${item.dataset.activityCount} 杯`;
      chart.querySelectorAll('[data-activity-date]').forEach((column) => column.classList.toggle('is-selected', column === item));
    };
    chart?.addEventListener('click', selectActivityDay);
    chart?.addEventListener('focusin', selectActivityDay);
    chart?.addEventListener('keydown', event => {
      const item = event.target.closest('[data-activity-date]');
      if (!item || !chart.contains(item) || !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      selectActivityDay(event);
    });
  }

  return Object.freeze({ bind, render });
}
