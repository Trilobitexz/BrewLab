import { renderBrewComparison } from './brew-comparison.js';
import { renderExperimentCards } from './brew-experiments.js';
import { renderFlavorAnalysis } from './flavor-analysis.js';
import { renderBrewHistoryRows } from './brew-history-view.js';
import { escapeHtml } from '../shared/format.js';
import { flavorTagPath, formatFlavorTag } from './sensory-descriptor-picker.js';

export function filterBrewHistory(brews, { query = '', dripper = '', period = 'all', now = Date.now() } = {}) {
  const normalizedQuery = String(query).toLowerCase();
  const cutoff = period === 'all' ? 0 : now - Number(period) * 86400000;
  return brews
    .filter((brew) => (
      (!normalizedQuery || `${brew.beanName} ${(brew.tags || []).map((tag) => `${formatFlavorTag(tag)} ${flavorTagPath(tag)}`).join(' ')} ${brew.note || ''}`.toLowerCase().includes(normalizedQuery))
      && (!dripper || brew.dripper === dripper)
      && new Date(brew.date).getTime() >= cutoff
    ))
    .sort((first, second) => new Date(second.date) - new Date(first.date));
}

function nextSelectedIds(selectedIds, id, checked) {
  const next = selectedIds.filter((value) => value !== id);
  if (checked) next.push(id);
  return next.slice(-2);
}

export function createBrewHistoryController({
  document,
  getBrews,
  getBeans,
  getExperiments,
  getPreferences,
  getKnowledgeArticleIndex = () => -1,
  openBrewDetails
}) {
  let selectedBrewIds = [];
  let bound = false;
  const labViews = ['records', 'compare', 'charts'];

  function setLabView(view, focus = false) {
    if (!labViews.includes(view)) return;
    for (const name of labViews) {
      const active = name === view;
      const tab = document.getElementById(`lab-tab-${name}`);
      const panel = document.getElementById(`lab-panel-${name}`);
      tab?.setAttribute('aria-selected', String(active));
      tab?.setAttribute('tabindex', active ? '0' : '-1');
      if (panel) panel.hidden = !active;
    }
    if (focus) document.getElementById(`lab-tab-${view}`)?.focus();
  }

  function renderSelectionStatus() {
    const count = selectedBrewIds.length;
    const label = `${count}/2`;
    const badge = document.getElementById('lab-selection-count');
    if (badge) {
      badge.textContent = label;
      badge.setAttribute('aria-label', `${count} 筆紀錄已選`);
    }
    const compareAction = document.getElementById('lab-open-compare');
    if (compareAction) {
      compareAction.hidden = count === 0;
      compareAction.setAttribute('aria-label', `比較已選紀錄，${count} / 2 筆`);
    }
    const actionCount = document.getElementById('lab-open-compare-count');
    if (actionCount) actionCount.textContent = label;
  }

  function selectedIds() {
    return [...selectedBrewIds];
  }

  function renderAnalysis() {
    const host = document.getElementById('flavor-analysis');
    if (!host) return;
    const filter = document.getElementById('analysis-bean-filter');
    host.innerHTML = renderFlavorAnalysis(getBrews(), getBeans(), filter?.value || '');
  }

  function updateDripperOptions(filter, brews) {
    if (!filter) return;
    const previous = filter.value;
    const values = [...new Set(brews.map((brew) => brew.dripper).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
    filter.innerHTML = `<option value="">所有濾杯</option>${values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('')}`;
    filter.value = values.includes(previous) ? previous : '';
  }

  function render() {
    const brews = getBrews();
    const experiments = getExperiments();
    const preferences = getPreferences();
    selectedBrewIds = selectedBrewIds.filter((id) => brews.some((brew) => String(brew.id) === id)).slice(-2);
    renderSelectionStatus();
    renderAnalysis();

    const dripperFilter = document.getElementById('filter-dripper');
    updateDripperOptions(dripperFilter, brews);
    const rows = filterBrewHistory(brews, {
      query: document.getElementById('history-search')?.value || '',
      dripper: dripperFilter?.value || '',
      period: document.getElementById('filter-time')?.value || 'all'
    });

    const count = document.getElementById('record-count');
    if (count) count.textContent = `${rows.length} 筆紀錄`;
    const historyBody = document.getElementById('history-body');
    if (historyBody) {
      historyBody.innerHTML = renderBrewHistoryRows(rows, selectedBrewIds, preferences.timezone, preferences.weightUnit, preferences.temperatureUnit);
    }
    const comparison = document.getElementById('brew-compare-slot');
    if (comparison) comparison.innerHTML = renderBrewComparison(brews, selectedBrewIds, preferences.weightUnit, preferences.temperatureUnit);
    const experimentList = document.getElementById('experiment-list');
    if (experimentList) experimentList.innerHTML = renderExperimentCards(experiments, brews, { timeZone: preferences.timezone, temperatureUnit: preferences.temperatureUnit, getKnowledgeArticleIndex });
  }

  function bind() {
    if (bound) return;
    bound = true;
    const viewSwitcher = document.getElementById('lab-view-switcher');
    viewSwitcher?.addEventListener('click', (event) => {
      const target = event.target.closest('[data-lab-view], [data-lab-view-target]');
      if (!target) return;
      setLabView(target.dataset.labView || target.dataset.labViewTarget);
    });
    viewSwitcher?.addEventListener('keydown', (event) => {
      const current = event.target.closest('[role="tab"][data-lab-view]');
      if (!current) return;
      const currentIndex = labViews.indexOf(current.dataset.labView);
      let nextIndex = currentIndex;
      if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % labViews.length;
      else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + labViews.length) % labViews.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = labViews.length - 1;
      else return;
      event.preventDefault();
      setLabView(labViews[nextIndex], true);
    });
    document.getElementById('lab-open-compare')?.addEventListener('click', () => setLabView('compare'));
    document.getElementById('lab-back-records')?.addEventListener('click', () => setLabView('records'));
    document.getElementById('history-search')?.addEventListener('input', render);
    document.getElementById('filter-dripper')?.addEventListener('change', render);
    document.getElementById('filter-time')?.addEventListener('change', render);
    document.getElementById('history-body')?.addEventListener('click', (event) => {
      if (event.target.closest('.brew-compare-select')) return;
      const row = event.target.closest('tr[data-brew-id]');
      if (row) openBrewDetails(row.dataset.brewId);
    });
    document.getElementById('history-body')?.addEventListener('change', (event) => {
      const input = event.target.closest('.brew-compare-select');
      if (!input) return;
      selectedBrewIds = nextSelectedIds(selectedBrewIds, input.value, input.checked);
      render();
    });
    document.getElementById('flavor-analysis')?.addEventListener('change', (event) => {
      if (event.target.id === 'analysis-bean-filter') renderAnalysis();
    });
  }

  return { bind, render, renderAnalysis, selectedIds, setLabView };
}
