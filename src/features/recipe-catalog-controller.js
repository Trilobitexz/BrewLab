import { readRecipeForm, renderRecipeCards, renderRecipeFormFields } from './recipe-catalog-view.js';
import { escapeHtml } from '../shared/format.js';
import { businessErrorMessage } from '../shared/business-error-message.js';

export function createRecipeCatalogController({
  document,
  getBeans,
  getRecipes,
  getPreferences,
  catalogService,
  openModal,
  closeModal,
  renderAll,
  renderDurationFields,
  readDuration,
  toast,
  applyRecipe,
  simulateRecipe
}) {
  function renderRecipes() {
    const grid = document.getElementById('recipe-grid');
    if (!grid) return;
    const preferences = getPreferences();
    const beans = getBeans();
    grid.innerHTML = renderRecipeCards({ recipes: getRecipes(), beans, preferences });
  }

  function openRecipe() {
    openModal(`<div class="modal-head"><div><h2>建立沖煮模板</h2><p>把測試成功的參數保存下來，隨時套用。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="create-recipe"><div class="form-grid">${renderRecipeFormFields(null, getPreferences(), getBeans(), renderDurationFields)}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">保存模板</button></div></form>`);
  }

  function editRecipe(id) {
    const recipe = getRecipes().find(item => String(item.id) === String(id));
    if (!recipe) return;
    openModal(`<div class="modal-head"><div><h2>編輯沖煮模板</h2><p>更新後的新參數會套用在下次沖煮。</p></div><button class="close" type="button" data-catalog-action="close-modal" aria-label="關閉">×</button></div><form class="form" data-catalog-form="edit-recipe" data-record-id="${escapeHtml(recipe.id)}"><div class="form-grid">${renderRecipeFormFields(recipe, getPreferences(), getBeans(), renderDurationFields)}</div><div class="modal-actions"><button type="button" class="btn btn-light" data-brewlab-action="delete-recipe" data-record-id="${escapeHtml(recipe.id)}">刪除模板</button><button type="button" class="btn btn-light" data-catalog-action="close-modal">取消</button><button class="btn btn-primary">儲存模板</button></div></form>`);
  }

  function saveRecipe(event, id = '') {
    event.preventDefault();
    const existing = id ? getRecipes().find(item => String(item.id) === String(id)) : null;
    if (id && !existing) return;
    const recipe = { ...(existing || {}), id: existing?.id || `r${Date.now()}`, ...readRecipeForm(event.target, getPreferences(), readDuration, existing) };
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

  function deleteRecipe(id) {
    const result = catalogService.removeRecipe(id);
    if (!result.ok) return;
    void result.syncPromise;
    closeModal();
    renderAll();
    toast('模板已刪除');
  }

  function handleAction(action, id) {
    if (action === 'edit-recipe') editRecipe(id);
    else if (action === 'delete-recipe') deleteRecipe(id);
    else if (action === 'apply-recipe') applyRecipe(id);
    else if (action === 'simulate-recipe') simulateRecipe(id);
    else return false;
    return true;
  }

  function handleSubmit(event) {
    const form = event.target.closest('[data-catalog-form]');
    if (!form || !['create-recipe', 'edit-recipe'].includes(form.dataset.catalogForm)) return false;
    saveRecipe(event, form.dataset.recordId || '');
    return true;
  }

  return Object.freeze({ renderRecipes, openRecipe, editRecipe, deleteRecipe, handleAction, handleSubmit });
}
