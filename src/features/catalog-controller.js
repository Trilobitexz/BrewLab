import { roastAge } from './brew-insights.js';
import { escapeHtml, ratio } from '../shared/format.js';
import { formatTemperature, formatWeight, fromTemperatureInput, fromWeightInput, temperatureInputBounds, toTemperatureInput, toWeightInput, weightInputStep } from '../shared/units.js';

const ROAST_LEVELS = ['淺焙', '淺中焙', '中焙', '中深焙', '深焙'];

function durationLabel(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function recipeDurationFields(totalSeconds, renderDurationFields) {
  return renderDurationFields(totalSeconds);
}

function recipeParameterFields(parameters, preferences) {
  const weightUnit = preferences.weightUnit;
  const temperatureUnit = preferences.temperatureUnit;
  const dose = parameters.dose ?? preferences.dose;
  const water = parameters.water ?? preferences.water;
  const temp = parameters.temp ?? preferences.temp;
  const doseMinimum = weightUnit === 'oz' ? '0.001' : '0.1';
  const waterMinimum = weightUnit === 'oz' ? '0.001' : '1';
  const temperatureBounds = temperatureInputBounds(temperatureUnit);
  return `<div class="field"><label>咖啡粉量 <span>${weightUnit}</span></label><input name="dose" type="number" min="${doseMinimum}" step="${weightInputStep(weightUnit, 'dose')}" required value="${toWeightInput(dose, weightUnit)}"></div><div class="field"><label>總水量 <span>${weightUnit}</span></label><input name="water" type="number" min="${waterMinimum}" step="${weightInputStep(weightUnit, 'water')}" required value="${toWeightInput(water, weightUnit)}"></div><div class="field"><label>水溫 <span>°${temperatureUnit}</span></label><input name="temp" type="number" min="${temperatureBounds.min}" max="${temperatureBounds.max}" step="${temperatureBounds.step}" required value="${toTemperatureInput(temp, temperatureUnit)}"></div>`;
}

function recipeSourceFields(recipe = {}) {
  return `<div class="section-label full">步驟與來源（選填）</div><div class="field full"><label>沖煮步驟 <span>每行一段</span></label><textarea name="brewSteps" maxlength="2400" placeholder="例如 00:00｜注水至累計 50 g">${escapeHtml(recipe.brewSteps || '')}</textarea></div><div class="field"><label>主要來源標題</label><input name="sourceTitle" maxlength="160" value="${escapeHtml(recipe.sourceTitle || '')}" placeholder="影片或文章名稱"></div><div class="field"><label>主要來源網址</label><input name="sourceUrl" type="url" pattern="https://.+" maxlength="500" value="${escapeHtml(recipe.sourceUrl || '')}" placeholder="https://…"></div><div class="field"><label>補充來源標題 <span>選填</span></label><input name="relatedSourceTitle" maxlength="160" value="${escapeHtml(recipe.relatedSourceTitle || '')}" placeholder="延伸參考"></div><div class="field"><label>補充來源網址</label><input name="relatedSourceUrl" type="url" pattern="https://.+" maxlength="500" value="${escapeHtml(recipe.relatedSourceUrl || '')}" placeholder="https://…"></div><div class="field full"><label>來源依據與參數註記</label><textarea name="sourceNote" maxlength="2000" placeholder="說明原始參數、換算值或尚未核實之處">${escapeHtml(recipe.sourceNote || '')}</textarea></div>`;
}

function recipeReferences(recipe) {
  const references = [
    { title: recipe.sourceTitle, url: recipe.sourceUrl },
    { title: recipe.relatedSourceTitle, url: recipe.relatedSourceUrl }
  ].filter(item => item.title && typeof item.url === 'string' && item.url.startsWith('https://'));
  const links = references.map(item => `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)} ↗</a>`).join('');
  const steps = String(recipe.brewSteps || '').split(/\r?\n/).filter(Boolean).map(step => `<li>${escapeHtml(step)}</li>`).join('');
  return `<details class="recipe-method"><summary>沖煮步驟與來源</summary>${steps ? `<ol class="recipe-steps">${steps}</ol>` : '<p class="recipe-source-note">尚未補充分段步驟。</p>'}${recipe.sourceNote ? `<p class="recipe-source-note">${escapeHtml(recipe.sourceNote)}</p>` : ''}<div class="recipe-sources">${links || '<span>自訂模板尚未附來源</span>'}</div></details>`;
}

function beanFields(bean = {}) {
  return `<div class="field full"><label>咖啡豆名稱 <span>必填</span></label><input name="name" maxlength="120" required ${bean.name ? `value="${escapeHtml(bean.name)}"` : 'placeholder="例如 衣索比亞 谷吉・烏拉嘎"'}></div><div class="field"><label>烘豆商 <span>選填</span></label><input name="roaster" maxlength="120" value="${escapeHtml(bean.roaster || '')}" placeholder="烘豆品牌"></div><div class="field"><label>產區 <span>選填</span></label><input name="origin" maxlength="160" value="${escapeHtml(bean.origin || '')}" placeholder="國家、產區"></div><div class="field"><label>處理法 <span>選填</span></label><input name="process" maxlength="120" value="${escapeHtml(bean.process || '')}" placeholder="日曬、水洗…"></div><div class="field"><label>烘焙度 <span>選填</span></label><select name="roastLevel"><option value="">尚未設定</option>${ROAST_LEVELS.map(level => `<option ${bean.roastLevel === level ? 'selected' : ''}>${level}</option>`).join('')}</select></div><div class="field"><label>烘焙日期 <span>選填</span></label><input name="roastDate" type="date" value="${escapeHtml(bean.roastDate || '')}"></div><div class="field full"><label>風味描述 <span>選填</span></label><input name="flavorNotes" maxlength="500" value="${escapeHtml(bean.flavorNotes || '')}" placeholder="例如 莓果、可可、柑橘"></div>${bean.id ? `<div class="field full"><label>備註 <span>選填</span></label><textarea name="note" maxlength="2000">${escapeHtml(bean.note || '')}</textarea></div>` : ''}`;
}

function recipeBeanOptions(beans, recipe) {
  const activeBeans = beans.filter(bean => !bean.archivedAt);
  const selectedId = String(recipe?.beanId || '');
  const unavailable = selectedId && !activeBeans.some(bean => String(bean.id) === selectedId)
    ? beans.find(bean => String(bean.id) === selectedId)
    : null;
  const retainedOption = selectedId && !activeBeans.some(bean => String(bean.id) === selectedId)
    ? `<option value="${escapeHtml(selectedId)}" selected>${escapeHtml(unavailable?.name || '原適用豆款')}（${unavailable ? '已封存' : '資料不存在'}）</option>`
    : '';
  const options = activeBeans.map(bean => `<option value="${escapeHtml(bean.id)}" ${selectedId === String(bean.id) ? 'selected' : ''}>${escapeHtml(bean.name)}</option>`).join('');
  return `<option value="" ${selectedId ? '' : 'selected'}>通用模板</option>${retainedOption}${options}`;
}

function recipeFormFields(recipe, preferences, beans, renderDurationFields) {
  const values = recipe || {};
  return `<div class="field full"><label>模板名稱 <span>必填</span></label><input name="name" maxlength="120" required ${values.name ? `value="${escapeHtml(values.name)}"` : 'placeholder="例如 清透明亮・V60"'}></div>${recipeParameterFields(values, preferences)}${recipeDurationFields(values.time ?? preferences.time, renderDurationFields)}<div class="field"><label>濾杯</label><input name="dripper" maxlength="80" required value="${escapeHtml(values.dripper || '')}" placeholder="例如 Hario V60"></div><div class="field"><label>適用豆款 <span>選填</span></label><select name="beanId">${recipeBeanOptions(beans, values)}</select></div><div class="field"><label>磨豆機 <span>選填</span></label><input name="grinder" maxlength="120" value="${escapeHtml(values.grinder ?? preferences.grinder ?? '')}" placeholder="磨豆機名稱"></div><div class="field"><label>研磨設定 <span>選填</span></label><input name="grind" maxlength="120" value="${escapeHtml(values.grind ?? preferences.grind ?? '')}" placeholder="刻度或描述"></div>${recipeSourceFields(values)}`;
}

function readRecipeForm(form, preferences, readDuration) {
  const data = new FormData(form);
  return {
    name: String(data.get('name') || '').trim(),
    dose: fromWeightInput(data.get('dose'), preferences.weightUnit),
    water: fromWeightInput(data.get('water'), preferences.weightUnit),
    temp: fromTemperatureInput(data.get('temp'), preferences.temperatureUnit),
    time: readDuration(form),
    dripper: String(data.get('dripper') || '').trim(),
    beanId: String(data.get('beanId') || ''),
    grinder: String(data.get('grinder') || '').trim(),
    grind: String(data.get('grind') || '').trim(),
    brewSteps: String(data.get('brewSteps') || '').trim(),
    sourceTitle: String(data.get('sourceTitle') || '').trim(),
    sourceUrl: String(data.get('sourceUrl') || '').trim(),
    relatedSourceTitle: String(data.get('relatedSourceTitle') || '').trim(),
    relatedSourceUrl: String(data.get('relatedSourceUrl') || '').trim(),
    sourceNote: String(data.get('sourceNote') || '').trim()
  };
}

export function createCatalogController({
  document,
  getBeans,
  getRecipes,
  getBrews,
  getPreferences,
  catalogService,
  openModal,
  closeModal,
  renderAll,
  renderDurationFields,
  readDuration,
  formatDate,
  toast,
  confirm = message => globalThis.confirm(message),
  applyRecipe,
  simulateRecipe
}) {
  let showArchivedBeans = false;
  let bound = false;

  function renderBeans() {
    const beans = getBeans();
    const preferences = getPreferences();
    const query = (document.getElementById('bean-search')?.value || '').toLowerCase();
    const list = beans.filter(bean => Boolean(bean.archivedAt) === showArchivedBeans
      && `${bean.name} ${bean.origin || ''} ${bean.process || ''}`.toLowerCase().includes(query));
    const count = document.getElementById('bean-count');
    const toggle = document.getElementById('show-archived-beans');
    if (count) count.textContent = `${list.length} 款${showArchivedBeans ? '已封存' : '豆子'}`;
    if (toggle) {
      const archivedCount = beans.filter(bean => bean.archivedAt).length;
      const activeCount = beans.filter(bean => !bean.archivedAt).length;
      toggle.textContent = showArchivedBeans ? `查看使用中豆款（${activeCount}）` : `查看已封存（${archivedCount}）`;
      toggle.setAttribute('aria-pressed', String(showArchivedBeans));
    }
    const grid = document.getElementById('bean-grid');
    if (!grid) return;
    grid.innerHTML = list.map(bean => {
      const age = roastAge(bean);
      const action = showArchivedBeans
        ? `<button class="btn btn-light btn-small" data-brewlab-action="restore-bean" data-record-id="${escapeHtml(bean.id)}">恢復豆款</button>`
        : `<button class="btn btn-quiet btn-small" aria-label="編輯 ${escapeHtml(bean.name)}" data-brewlab-action="edit-bean" data-record-id="${escapeHtml(bean.id)}">•••</button>`;
      const brewCount = getBrews().filter(brew => String(brew.beanId) === String(bean.id)).length;
      return `<article class="card bean-card ${showArchivedBeans ? 'bean-card-archived' : ''}"><div class="bean-card-top"><div class="bean-status-group"><span class="pill">${showArchivedBeans ? '已封存' : escapeHtml(bean.roastLevel || '尚未設定烘焙度')}</span>${showArchivedBeans ? '' : `<span class="roast-status ${age.tone}">${escapeHtml(age.label)}</span>`}</div>${action}</div><div class="bean-avatar" style="margin-top:14px">☕</div><div class="bean-title">${escapeHtml(bean.name)}</div><div class="bean-origin">${escapeHtml(bean.roaster || '')}　${escapeHtml(bean.origin || '產區未填寫')}</div><div class="bean-tags">${[bean.process, bean.flavorNotes].filter(Boolean).map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('') || '<span class="tag">可補充風味資料</span>'}</div><div class="bean-foot"><span>烘焙日期　${bean.roastDate ? formatDate(bean.roastDate, preferences.timezone) : '未記錄'}</span><span>${brewCount} 次沖煮</span></div></article>`;
    }).join('') || `<div class="empty">${showArchivedBeans ? '目前沒有已封存的咖啡豆' : '還沒有咖啡豆資料'}</div>`;
  }

  function beanLabel(recipe, beans) {
    const bean = beans.find(item => String(item.id) === String(recipe.beanId));
    return bean ? `${escapeHtml(bean.name)}${bean.archivedAt ? '（已封存）' : ''}` : '通用模板';
  }

  function renderRecipes() {
    const grid = document.getElementById('recipe-grid');
    if (!grid) return;
    const preferences = getPreferences();
    const beans = getBeans();
    grid.innerHTML = getRecipes().map(recipe => {
      const id = escapeHtml(recipe.id);
      return `<article class="card recipe-card"><div class="bean-card-top"><span class="pill">${beanLabel(recipe, beans)}</span><button class="btn btn-quiet btn-small" data-brewlab-action="edit-recipe" data-record-id="${id}">•••</button></div><div class="bean-avatar" style="margin-top:14px">◉</div><h3>${escapeHtml(recipe.name)}</h3><div class="sub">${escapeHtml(recipe.dripper)}</div><div class="specs"><div>粉量<strong>${formatWeight(recipe.dose, preferences.weightUnit)}</strong></div><div>水量<strong>${formatWeight(recipe.water, preferences.weightUnit)}</strong></div><div>水溫<strong>${formatTemperature(recipe.temp, preferences.temperatureUnit)}</strong></div><div>粉水比<strong>1 : ${ratio(recipe.dose, recipe.water)}</strong></div><div>總時間<strong>${durationLabel(recipe.time)}</strong></div><div>研磨設定<strong>${escapeHtml(recipe.grind || '未設定')}</strong></div></div>${recipeReferences(recipe)}<div class="recipe-foot"><button class="btn btn-light btn-small" data-brewlab-action="apply-recipe" data-record-id="${id}">套用模板</button><button class="btn btn-quiet btn-small" data-brewlab-action="simulate-recipe" data-record-id="${id}">手沖模擬</button><button class="btn btn-quiet btn-small" data-brewlab-action="edit-recipe" data-record-id="${id}">編輯</button></div></article>`;
    }).join('') || '<div class="empty">建立你的第一個模板。</div>';
  }

  function openBean() {
    openModal(`<div class="modal-head"><div><h2>新增咖啡豆</h2><p>先記下豆名，其餘資料可以之後補齊。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="create-bean"><div class="form-grid">${beanFields()}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">保存豆款</button></div></form>`);
  }

  function editBean(id) {
    const bean = getBeans().find(item => String(item.id) === String(id) && !item.archivedAt);
    if (!bean) return;
    openModal(`<div class="modal-head"><div><h2>編輯咖啡豆</h2><p>可先填已知資料，其餘欄位之後再補。</p><p class="form-hint">更改豆名會更新豆款與關聯模板顯示；既有沖煮紀錄保留當時名稱。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="edit-bean" data-record-id="${escapeHtml(bean.id)}"><div class="form-grid">${beanFields(bean)}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-brewlab-action="archive-bean" data-record-id="${escapeHtml(bean.id)}">封存豆款</button><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">儲存資料</button></div></form>`);
  }

  function openRecipe() {
    openModal(`<div class="modal-head"><div><h2>建立沖煮模板</h2><p>把測試成功的參數保存下來，隨時套用。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="create-recipe"><div class="form-grid">${recipeFormFields(null, getPreferences(), getBeans(), renderDurationFields)}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">保存模板</button></div></form>`);
  }

  function editRecipe(id) {
    const recipe = getRecipes().find(item => String(item.id) === String(id));
    if (!recipe) return;
    openModal(`<div class="modal-head"><div><h2>編輯沖煮模板</h2><p>更新後的新參數會套用在下次沖煮。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="edit-recipe" data-record-id="${escapeHtml(recipe.id)}"><div class="form-grid">${recipeFormFields(recipe, getPreferences(), getBeans(), renderDurationFields)}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-brewlab-action="delete-recipe" data-record-id="${escapeHtml(recipe.id)}">刪除模板</button><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">儲存模板</button></div></form>`);
  }

  function saveBean(event, id = '') {
    event.preventDefault();
    const data = new FormData(event.target);
    const fields = Object.fromEntries(['name', 'roaster', 'origin', 'process', 'roastLevel', 'roastDate', 'flavorNotes', 'note'].map(field => [field, data.get(field) ?? '']));
    const result = id ? catalogService.updateBean(id, fields) : catalogService.createBean({ id: `b${Date.now()}`, ...fields });
    if (!result.ok) {
      toast(result.error?.message || '咖啡豆資料無法保存，請確認必填欄位與資料長度');
      return;
    }
    void result.syncPromise;
    closeModal();
    renderAll();
    toast(id ? (result.renamed ? '豆款已改名；既有沖煮紀錄保留當時名稱' : '咖啡豆資料已更新') : '咖啡豆已加入豆單');
  }

  function saveRecipe(event, id = '') {
    event.preventDefault();
    const existing = id ? getRecipes().find(item => String(item.id) === String(id)) : null;
    if (id && !existing) return;
    const recipe = { ...(existing || {}), id: existing?.id || `r${Date.now()}`, ...readRecipeForm(event.target, getPreferences(), readDuration) };
    const result = catalogService.saveRecipe(recipe);
    if (!result.ok) {
      toast('沖煮模板資料無法保存，請檢查豆款、數值和來源網址');
      return;
    }
    void result.syncPromise;
    closeModal();
    renderAll();
    toast(id ? '沖煮模板已更新' : '沖煮模板已保存');
  }

  function archiveBean(id) {
    const bean = getBeans().find(item => String(item.id) === String(id));
    if (!bean || bean.archivedAt || !confirm(`封存「${bean.name}」？沖煮紀錄會保留，你之後可以恢復這款豆子。`)) return;
    const result = catalogService.archiveBean(id);
    if (!result.ok) return;
    void result.syncPromise;
    closeModal();
    renderAll();
    toast('咖啡豆已封存；歷史沖煮紀錄仍保留');
  }

  function restoreBean(id) {
    const result = catalogService.restoreBean(id);
    if (!result.ok) return;
    void result.syncPromise;
    showArchivedBeans = false;
    renderAll();
    toast('咖啡豆已恢復');
  }

  function deleteRecipe(id) {
    const result = catalogService.removeRecipe(id);
    if (!result.ok) return;
    void result.syncPromise;
    closeModal();
    renderAll();
    toast('模板已刪除');
  }

  function toggleArchivedBeans() {
    showArchivedBeans = !showArchivedBeans;
    renderBeans();
  }

  function handleAction(action, id) {
    if (action === 'edit-bean') editBean(id);
    else if (action === 'archive-bean') archiveBean(id);
    else if (action === 'restore-bean') restoreBean(id);
    else if (action === 'edit-recipe') editRecipe(id);
    else if (action === 'delete-recipe') deleteRecipe(id);
    else if (action === 'apply-recipe') applyRecipe(id);
    else if (action === 'simulate-recipe') simulateRecipe(id);
    else return false;
    return true;
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.getElementById('bean-search')?.addEventListener('input', renderBeans);
    document.getElementById('show-archived-beans')?.addEventListener('click', toggleArchivedBeans);
    document.addEventListener('click', event => {
      const closeButton = event.target.closest('[data-catalog-action="close-modal"]');
      if (closeButton) {
        closeModal();
        return;
      }
      const openButton = event.target.closest('[data-catalog-action="open-bean"], [data-catalog-action="open-recipe"]');
      if (openButton) {
        if (openButton.dataset.catalogAction === 'open-bean') openBean();
        else openRecipe();
        return;
      }
      const button = event.target.closest('[data-brewlab-action]');
      if (button) handleAction(button.dataset.brewlabAction, button.dataset.recordId);
    });
    document.addEventListener('submit', event => {
      const form = event.target.closest('[data-catalog-form]');
      if (!form) return;
      const id = form.dataset.recordId || '';
      if (form.dataset.catalogForm === 'create-bean') saveBean(event);
      else if (form.dataset.catalogForm === 'edit-bean') saveBean(event, id);
      else if (form.dataset.catalogForm === 'create-recipe') saveRecipe(event);
      else if (form.dataset.catalogForm === 'edit-recipe') saveRecipe(event, id);
    });
  }

  return Object.freeze({ bind, renderBeans, renderRecipes, openBean, openRecipe, editBean, editRecipe, archiveBean, restoreBean, deleteRecipe, toggleArchivedBeans });
}
