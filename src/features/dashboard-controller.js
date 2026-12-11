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
    const loadingTargets = [chart, stats, recentList, miniRecipes].filter(Boolean);

    if (isCloudLoading()) {
      loadingTargets.forEach(target => target.setAttribute('aria-busy', 'true'));
      const loading = message => `<div class="empty dashboard-loading"><span class="dashboard-loading-indicator" aria-hidden="true"></span><span>${message}</span></div>`;
      if (chart) chart.innerHTML = loading('正在載入雲端沖煮紀錄…');
      if (stats) stats.innerHTML = `<div class="empty dashboard-loading" role="status" aria-live="polite"><span class="dashboard-loading-indicator" aria-hidden="true"></span><span>正在安全載入帳號資料，完成後會顯示總覽。</span></div>`;
      if (recentList) recentList.innerHTML = loading('正在載入沖煮紀錄…');
      if (miniRecipes) miniRecipes.innerHTML = loading('正在載入沖煮模板…');
      afterRender();
      return;
    }
    loadingTargets.forEach(target => target.setAttribute('aria-busy', 'false'));

    if (chart) chart.innerHTML = renderActivityChart(brews, { timeZone: preferences.timezone });

    const average = brews.length
      ? (brews.reduce((total, brew) => total + (Number(brew.rating) || 0), 0) / brews.length).toFixed(1)
      : '—';
    const activeBeans = beans.filter(bean => !bean.archivedAt);
    if (stats) {
      stats.innerHTML = `<div class="stat"><div class="stat-top">沖煮紀錄</div><div class="stat-value">${brews.length}<small> 杯</small></div><div class="stat-note">全部已載入紀錄</div></div><div class="stat"><div class="stat-top">個人喜好平均</div><div class="stat-value">${average}<small> / 5</small></div><div class="stat-note">依目前紀錄計算</div></div><button class="stat stat-link" type="button" data-navigate-page="beans" aria-label="目前豆款，${activeBeans.length} 款，前往咖啡豆"><span class="stat-top">目前豆款</span><span class="stat-value">${activeBeans.length}<small> 款</small></span><span class="stat-note">查看收藏清單　→</span></button><button class="stat stat-link" type="button" data-navigate-page="recipes" aria-label="沖煮模板，${recipes.length} 組，前往模板"><span class="stat-top">沖煮模板</span><span class="stat-value">${recipes.length}<small> 組</small></span><span class="stat-note">查看配方　→</span></button>`;
    }

    if (recentList) {
      recentList.innerHTML = brews.slice()
        .sort((first, second) => new Date(second.date) - new Date(first.date))
        .slice(0, 4)
        .map((brew, index) => `<div class="brew-item" data-brew-id="${escapeHtml(brew.id)}" tabindex="0" role="button" aria-label="查看 ${escapeHtml(brew.beanName)} 沖煮詳情；個人喜好評分 ${Number(brew.rating || 0).toFixed(1)} 分，滿分 5 分"><div class="brew-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</div><div class="brew-summary"><div class="brew-title" data-user-content>${escapeHtml(brew.beanName)}</div><div class="brew-meta">${formatDate(brew.date, preferences.timezone)}　·　<span data-user-content>${escapeHtml(brew.dripper)}</span>　·　${formatWeight(brew.dose, preferences.weightUnit)} / ${formatWeight(brew.water, preferences.weightUnit)}　·　${formatDuration(brew.time)}</div></div><div class="brew-rating"><strong>${Number(brew.rating || 0).toFixed(1)}</strong><small>/ 5</small></div></div>`)
        .join('') || '<div class="empty">還沒有沖煮紀錄，開始記下第一杯吧。</div>';
    }

    if (miniRecipes) {
      miniRecipes.innerHTML = recipes.slice(0, 3)
        .map(recipe => `<div class="template-row"><div><div class="template-name" data-user-content>${escapeHtml(recipe.name)}</div><div class="template-detail">${formatWeight(recipe.dose, preferences.weightUnit)} · ${formatTemperature(recipe.temp, preferences.temperatureUnit)} · <span data-user-content>${escapeHtml(recipe.dripper)}</span></div></div><button class="btn btn-quiet btn-small" data-brewlab-action="apply-recipe" data-record-id="${escapeHtml(recipe.id)}">套用</button></div>`)
        .join('') || '<div class="empty">建立你的第一個模板。</div>';
    }

    afterRender();
  }

  function bind() {
    if (bound) return;
    bound = true;
    const recentList = document.getElementById('recent-list');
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
  }

  return Object.freeze({ bind, render });
}
