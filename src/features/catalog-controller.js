import { roastAge, roastFreshnessGroup } from './brew-insights.js';
import { readRecipeForm, renderBeanCards, renderBeanFields, renderRecipeCards, renderRecipeFormFields } from './catalog-view.js';
import { escapeHtml } from '../shared/format.js';
import { businessErrorMessage } from '../shared/business-error-message.js';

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
  let freshnessFilter = 'all';
  let bound = false;

  function renderBeans() {
    const beans = getBeans();
    const preferences = getPreferences();
    const query = (document.getElementById('bean-search')?.value || '').toLowerCase();
    const matching = beans.filter(bean => Boolean(bean.archivedAt) === showArchivedBeans
      && `${bean.name} ${bean.origin || ''} ${bean.process || ''}`.toLowerCase().includes(query));
    const freshness = document.getElementById('bean-freshness-filter');
    const groupFor = bean => roastFreshnessGroup(roastAge(bean).tone);
    const filterOptions = [['all', '全部狀態'], ['resting', '養豆中'], ['fresh', '賞味期'], ['priority', '建議優先品飲'], ['unknown', '日期未記錄／待確認']];
    if (freshness) {
      const selected = freshness.value || freshnessFilter;
      const counts = Object.fromEntries(filterOptions.slice(1).map(([key]) => [key, matching.filter(bean => groupFor(bean) === key).length]));
      freshness.innerHTML = filterOptions.map(([key, label]) => `<option value="${key}">${label}（${key === 'all' ? matching.length : counts[key]}）</option>`).join('');
      freshness.value = filterOptions.some(([key]) => key === selected) ? selected : 'all';
      const filterLabel = freshness.closest('.bean-freshness-filter');
      if (filterLabel) filterLabel.hidden = showArchivedBeans;
      freshnessFilter = freshness.value;
    }
    const list = matching.filter(bean => showArchivedBeans || freshnessFilter === 'all' || groupFor(bean) === freshnessFilter);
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
    const emptyMessage = matching.length || query || freshnessFilter !== 'all'
      ? '目前沒有符合條件的豆款；請調整搜尋或烘焙狀態。'
      : '';
    grid.innerHTML = renderBeanCards({ beans: list, showArchivedBeans, brews: getBrews(), preferences, formatDate, getRoastAge: roastAge, emptyMessage });
  }

  function renderRecipes() {
    const grid = document.getElementById('recipe-grid');
    if (!grid) return;
    const preferences = getPreferences();
    const beans = getBeans();
    grid.innerHTML = renderRecipeCards({ recipes: getRecipes(), beans, preferences });
  }

  function openBean() {
    openModal(`<div class="modal-head"><div><h2>新增咖啡豆</h2><p>先記下豆名，其餘資料可以之後補齊。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="create-bean"><div class="form-grid">${renderBeanFields()}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">保存豆款</button></div></form>`);
  }

  function editBean(id) {
    const bean = getBeans().find(item => String(item.id) === String(id) && !item.archivedAt);
    if (!bean) return;
    openModal(`<div class="modal-head"><div><h2>編輯咖啡豆</h2><p>可先填已知資料，其餘欄位之後再補。</p><p class="form-hint">更改豆名會更新豆款與關聯模板顯示；既有沖煮紀錄保留當時名稱。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="edit-bean" data-record-id="${escapeHtml(bean.id)}"><div class="form-grid">${renderBeanFields(bean)}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-brewlab-action="archive-bean" data-record-id="${escapeHtml(bean.id)}">封存豆款</button><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">儲存資料</button></div></form>`);
  }

  function openRecipe() {
    openModal(`<div class="modal-head"><div><h2>建立沖煮模板</h2><p>把測試成功的參數保存下來，隨時套用。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="create-recipe"><div class="form-grid">${renderRecipeFormFields(null, getPreferences(), getBeans(), renderDurationFields)}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">保存模板</button></div></form>`);
  }

  function editRecipe(id) {
    const recipe = getRecipes().find(item => String(item.id) === String(id));
    if (!recipe) return;
    openModal(`<div class="modal-head"><div><h2>編輯沖煮模板</h2><p>更新後的新參數會套用在下次沖煮。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="edit-recipe" data-record-id="${escapeHtml(recipe.id)}"><div class="form-grid">${renderRecipeFormFields(recipe, getPreferences(), getBeans(), renderDurationFields)}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-brewlab-action="delete-recipe" data-record-id="${escapeHtml(recipe.id)}">刪除模板</button><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">儲存模板</button></div></form>`);
  }

  function saveBean(event, id = '') {
    event.preventDefault();
    const data = new FormData(event.target);
    const fields = Object.fromEntries(['name', 'roaster', 'origin', 'process', 'roastLevel', 'roastDate', 'flavorNotes', 'note'].map(field => [field, data.get(field) ?? '']));
    const result = id ? catalogService.updateBean(id, fields) : catalogService.createBean({ id: `b${Date.now()}`, ...fields });
    if (!result.ok) {
      toast(businessErrorMessage(result.reason, '咖啡豆資料無法保存，請確認必填欄位與資料長度。'));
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
      toast(businessErrorMessage(result.reason, '沖煮模板資料無法保存，請檢查豆款、數值和來源網址。'));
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
    freshnessFilter = 'all';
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
    if (!showArchivedBeans) freshnessFilter = 'all';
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
    document.getElementById('bean-freshness-filter')?.addEventListener('change', event => {
      freshnessFilter = event.currentTarget.value;
      renderBeans();
    });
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
