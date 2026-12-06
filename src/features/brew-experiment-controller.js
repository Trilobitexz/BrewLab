import { escapeHtml, fmtDate, fmtTime } from '../shared/format.js';
import { formatTemperature } from '../shared/units.js';
import { EXPERIMENT_VARIABLE_OPTIONS } from './experiment-variable-options.js';

export function createBrewExperimentController({
  document,
  getBrews,
  getPreferences,
  experimentService,
  selectedBrewIds = () => [],
  openModal,
  closeModal,
  renderAll,
  renderHistory,
  toast,
  confirmDialog,
  allowEdit = () => true
}) {
  let bound = false;

  function selectedInputs() {
    return [...document.querySelectorAll('#modal [name="experimentBrew"]:checked')];
  }

  function updateBaseline() {
    const baseline = document.getElementById('experiment-baseline');
    if (!baseline) return;
    const selected = selectedInputs();
    const previous = baseline.value;
    baseline.innerHTML = selected.map((input, index) => {
      const brew = getBrews().find((item) => String(item.id) === input.value);
      if (!brew) return '';
      return `<option value="${escapeHtml(brew.id)}">${escapeHtml(brew.beanName)} · ${fmtDate(brew.date, getPreferences().timezone)} ${fmtTime(brew.date, getPreferences().timezone)}</option>`;
    }).join('') || '<option value="">先選擇至少兩杯</option>';
    if (selected.some((input) => input.value === previous)) baseline.value = previous;
    else if (selected.length) baseline.value = selected[0].value;
  }

  function renderBrewChoices(beanId) {
    const list = document.getElementById('experiment-brew-choices');
    const baseline = document.getElementById('experiment-baseline');
    if (!list || !baseline) return;
    const available = getBrews().filter((brew) => String(brew.beanId || brew.beanName) === String(beanId));
    list.innerHTML = available.map((brew, index) => `<label class="experiment-choice"><input type="checkbox" name="experimentBrew" value="${escapeHtml(brew.id)}" ${index < 2 ? 'checked' : ''}><span><strong>${escapeHtml(brew.beanName)}</strong><small>${fmtDate(brew.date, getPreferences().timezone)} ${fmtTime(brew.date, getPreferences().timezone)} · ${escapeHtml(brew.dripper)} · ${formatTemperature(brew.temp, getPreferences().temperatureUnit)} · ★ ${Number(brew.rating || 0).toFixed(1)}</small></span></label>`).join('') || '<p class="analysis-empty">這款豆目前沒有沖煮紀錄。</p>';
    updateBaseline();
  }

  function open() {
    const brews = getBrews();
    const grouped = new Map();
    for (const brew of brews) {
      const key = String(brew.beanId || brew.beanName);
      grouped.set(key, (grouped.get(key) || 0) + 1);
    }
    const eligible = [...grouped].filter(([, count]) => count >= 2);
    if (!eligible.length) { toast('至少要有同一款豆的兩筆沖煮紀錄，才能建立實驗'); return; }
    const selected = selectedBrewIds();
    const defaultBean = eligible.find(([key]) => selected.some((id) => brews.find((brew) => String(brew.id) === id)?.beanId === key))?.[0] || eligible[0][0];
    const preferences = getPreferences();
    const beanOptions = eligible.map(([id, count]) => {
      const brew = brews.find((item) => String(item.beanId || item.beanName) === id);
      return `<option value="${escapeHtml(id)}" ${id === defaultBean ? 'selected' : ''}>${escapeHtml(brew?.beanName || id)}（${count} 筆）</option>`;
    }).join('');
    openModal(`<div class="modal-head"><div><h2>建立沖煮實驗</h2><p>先選一款豆，再選擇至少兩杯紀錄；設定基準杯後查看差異。</p></div><button class="close" data-experiment-action="close" aria-label="關閉">×</button></div><form class="form" data-experiment-form><div class="form-grid"><div class="field full"><label for="experiment-name">實驗名稱</label><input id="experiment-name" name="name" required maxlength="120" placeholder="例如 同一款豆，只改水溫"></div><div class="field"><label for="experiment-variable">主要變因</label><select id="experiment-variable" name="variable">${EXPERIMENT_VARIABLE_OPTIONS.map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select></div><div class="field"><label for="experiment-bean">比較同款豆</label><select id="experiment-bean" data-experiment-bean>${beanOptions}</select></div><div class="field full"><label>參與紀錄</label><div id="experiment-brew-choices" class="experiment-choices"></div><small class="field-hint">最多選 20 杯；建議保持粉量、濾杯等條件一致，避免一次改動多個變因。</small></div><div class="field full"><label for="experiment-baseline">基準杯</label><select id="experiment-baseline" name="baselineBrewId" required></select></div><div class="field full"><label>實驗備註 <span>選填</span></label><textarea name="notes" maxlength="2000" placeholder="記下本次想觀察的差異與控制條件"></textarea></div></div><div class="modal-actions"><button type="button" class="btn btn-light" data-experiment-action="close">取消</button><button class="btn btn-primary">建立並查看結果</button></div></form>`);
    renderBrewChoices(defaultBean);
  }

  function save(event) {
    event.preventDefault();
    if (!allowEdit(event)) return;
    const data = new FormData(event.target);
    const result = experimentService.save({
      id: `experiment-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
      name: String(data.get('name') || '').trim(),
      variable: String(data.get('variable') || 'other'),
      baselineBrewId: String(data.get('baselineBrewId') || ''),
      brewIds: data.getAll('experimentBrew').map(String),
      notes: String(data.get('notes') || '').trim()
    });
    if (!result.ok) {
      toast(result.reason === 'brew-count' ? '請選擇 2 到 20 筆沖煮紀錄' : result.reason === 'same-bean-required' ? '實驗紀錄必須屬於同一款咖啡豆' : result.reason === 'baseline-required' ? '請選擇實驗基準杯' : '請填寫實驗名稱');
      return;
    }
    void result.syncPromise;
    closeModal();
    renderAll();
    toast('沖煮實驗已建立');
  }

  function remove(id, event) {
    if (event && !allowEdit(event)) return;
    const experiment = experimentService.get?.(id);
    const visibleExperiment = experiment || document.querySelector(`[data-delete-experiment="${CSS.escape(String(id))}"]`)?.closest('.experiment-card');
    const name = visibleExperiment?.name || visibleExperiment?.querySelector('h3')?.textContent || '這組';
    if (!confirmDialog(`刪除「${name}」實驗分組？沖煮紀錄本身會保留。`)) return;
    const result = experimentService.remove(id);
    if (!result.ok) return;
    void result.syncPromise;
    renderHistory();
    toast('實驗分組已刪除，沖煮紀錄仍保留');
  }

  function bind() {
    if (bound) return;
    bound = true;
    const modal = document.getElementById('modal');
    modal?.addEventListener('change', (event) => {
      if (event.target.matches('[name="experimentBrew"]')) updateBaseline();
      if (event.target.matches('[data-experiment-bean]')) renderBrewChoices(event.target.value);
    });
    modal?.addEventListener('submit', (event) => {
      if (event.target.matches('[data-experiment-form]')) save(event);
    });
    modal?.addEventListener('click', (event) => {
      if (event.target.closest('[data-experiment-action="close"]')) closeModal();
    });
    document.getElementById('experiment-list')?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-delete-experiment]');
      if (button) remove(button.dataset.deleteExperiment, event);
    });
  }

  return Object.freeze({ bind, open, renderBrewChoices, updateBaseline, save, remove });
}
