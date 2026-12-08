import { escapeHtml, fmtLong, fmtTime, ratio } from '../shared/format.js';
import { formatTemperature, formatWeight, fromTemperatureInput, fromWeightInput, temperatureInputBounds, toTemperatureInput, toWeightInput, weightInputStep } from '../shared/units.js';
import { formatDuration, readDuration, writeDuration } from '../shared/duration.js';
import { brewParameters, latestBrewForBean, resolveBrewDefaults } from '../core/brew-defaults.js';
import { BODUM_GRINDER_NAME, DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder, mountBodumGrinderDial } from './bodum-grinder-dial.js';
import { resolveTemplateGrinder } from './grinder-adaptation.js';
import { hasSensoryRatings, sensoryDimensions, brewRadarSvg } from './brew-insights.js';
import { renderBrewForm } from './brew-form-view.js';
import { renderDurationFields } from './duration-field-view.js';
import { renderBrewDetail } from './brew-detail-view.js';
import { mountBrewTimer } from './brew-timer.js';
import { collectFlavorTags, customFlavorTags, flavorTagPath, formatFlavorTag, renderSavedSensoryDescriptors, renderSensoryDescriptorPicker } from './sensory-descriptor-picker.js';
import { waterForTargetRatio } from '../domain/brew-ratio.mjs';

function renderEditForm(brew, beans, preferences, rating) {
  const weightUnit = preferences.weightUnit;
  const temperatureUnit = preferences.temperatureUnit;
  const temperatureBounds = temperatureInputBounds(temperatureUnit);
  const selectableBeans = beans.filter((bean) => !bean.archivedAt || bean.id === brew.beanId);
  const beanOptions = selectableBeans.map((bean) => `<option value="${escapeHtml(bean.id)}" ${bean.id === brew.beanId ? 'selected' : ''}>${escapeHtml(bean.name)}${bean.archivedAt ? '（已封存）' : ''}</option>`).join('');
  const sensory = sensoryDimensions.map(([key, label]) => {
    const value = Math.min(5, Math.max(1, Number(brew[key]) || 3));
    return `<div class="field sensory-field"><label for="sensory-${key}">${label}</label><div class="sensory-input"><input id="sensory-${key}" name="${key}" type="range" min="1" max="5" step="1" value="${value}"><output>${value}</output></div></div>`;
  }).join('');
  const flavorPicker = preferences.sensoryMode === 'advanced' ? renderSensoryDescriptorPicker(brew.tags) : renderSavedSensoryDescriptors(brew.tags);
  const customTags = customFlavorTags(brew.tags).join('，');
  return `<div class="modal-head"><div><h2>編輯沖煮紀錄</h2><p>${fmtLong(brew.date, preferences.timezone)}・${fmtTime(brew.date, preferences.timezone)}（原紀錄時間保留）</p></div><button class="close" data-modal-close aria-label="關閉">×</button></div><form class="form" data-edit-brew-id="${escapeHtml(brew.id)}"><div class="form-grid"><div class="field full"><label>咖啡豆</label><select name="beanId" required>${beanOptions}</select></div><div class="section-label">沖煮參數</div><div class="field"><label>咖啡粉量 <span>${weightUnit}</span></label><input name="dose" type="number" min="0.01" step="${weightInputStep(weightUnit, 'dose')}" value="${toWeightInput(brew.dose, weightUnit)}" required></div><div class="field"><label>總水量 <span>${weightUnit}</span></label><input name="water" type="number" min="0.01" step="${weightInputStep(weightUnit, 'water')}" value="${toWeightInput(brew.water, weightUnit)}" required></div><div class="field"><label>水溫 <span>°${temperatureUnit}</span></label><input name="temp" type="number" min="${temperatureBounds.min}" max="${temperatureBounds.max}" step="${temperatureBounds.step}" value="${toTemperatureInput(brew.temp, temperatureUnit)}" required></div><div class="field"><label>濾杯</label><input name="dripper" maxlength="80" value="${escapeHtml(brew.dripper || '')}" required></div>${renderDurationFields(brew.time)}<div class="field"><label>磨豆機 <span>選填</span></label><input name="grinder" maxlength="120" value="${escapeHtml(brew.grinder || '')}"></div><div class="field"><label>研磨設定 <span>選填</span></label><input name="grind" maxlength="120" value="${escapeHtml(brew.grind || '')}"></div><div class="section-label">品飲結果</div><div class="field"><label>個人喜好評分 <span>1 不喜歡 · 5 很喜歡</span></label><div class="rating-control" id="rating-control">${[1, 2, 3, 4, 5].map((value) => `<button type="button" class="${value <= rating ? 'selected' : ''}" data-brew-rating="${value}" aria-label="${value} 分">★</button>`).join('')}</div></div><div class="section-label">感受強度（個人自評） <span>1（低）到 5（高）</span></div>${sensory}${flavorPicker}<div class="field"><label>${flavorPicker ? '其他風味描述' : '風味描述'} <span>選填</span></label><input name="tags" maxlength="900" value="${escapeHtml(customTags)}" placeholder="以逗號分隔；最多 10 項"></div><div class="field full"><label>品飲筆記 <span>選填</span></label><textarea name="note" maxlength="3000">${escapeHtml(brew.note || '')}</textarea></div></div><div class="modal-actions"><button type="button" class="btn btn-light" data-modal-close>取消</button><button class="btn btn-primary">儲存修改</button></div></form>`;
}

export function createBrewRecordController({
  document,
  getBrews,
  getBeans,
  getRecipes,
  getPreferences,
  getRating = () => 5,
  setRatingState = () => {},
  brewRecordService,
  catalogService,
  openModal,
  closeModal,
  renderAll,
  navigate,
  onBeanCreated = () => {},
  toast,
  confirmDialog,
  promptText,
  setTimerCleanup = () => {},
  setDialCleanup = () => {}
}) {
  let bound = false;

  function activeBeans() { return getBeans().filter((bean) => !bean.archivedAt); }
  function beanById(id) { return getBeans().find((bean) => bean.id === id && !bean.archivedAt); }
  function updateRatio() {
    const form = document.querySelector('#modal form');
    if (!form?.elements.dose || !form.elements.water) return;
    const value = document.getElementById('ratio-value');
    if (value) value.textContent = `1 : ${ratio(fromWeightInput(form.elements.dose.value, getPreferences().weightUnit), fromWeightInput(form.elements.water.value, getPreferences().weightUnit))}`;
    const preferences = getPreferences();
    const doseGrams = fromWeightInput(form.elements.dose.value, preferences.weightUnit);
    form.querySelectorAll('[data-apply-ratio]').forEach(button => {
      const target = Number(button.dataset.applyRatio);
      const water = waterForTargetRatio(doseGrams, target);
      const label = button.querySelector('[data-ratio-water]');
      if (label) label.textContent = water == null ? '輸入粉量' : `總水量 ${formatWeight(water, preferences.weightUnit)}`;
      button.disabled = water == null;
      button.setAttribute('aria-label', water == null ? `粉水比 1 比 ${target}，請先輸入粉量` : `套用粉水比 1 比 ${target}，總水量 ${formatWeight(water, preferences.weightUnit)}`);
    });
  }
  function applyBrewParameters(source) {
    const form = document.querySelector('#modal form');
    if (!form) return;
    const preferences = getPreferences();
    const parameters = brewParameters(source, preferences);
    Object.entries(parameters).forEach(([name, value]) => {
      if (name === 'time') writeDuration(form, value);
      else if (form.elements[name]) {
        form.elements[name].value = name === 'dose' || name === 'water' ? toWeightInput(value, preferences.weightUnit) : name === 'temp' ? toTemperatureInput(value, preferences.temperatureUnit) : value;
        if (name === 'grinder' || name === 'grind') form.elements[name].dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    updateRatio();
  }
  function applyTemplateGrinder(recipe) {
    const preferences = getPreferences();
    const adaptation = resolveTemplateGrinder(recipe, preferences);
    if (!adaptation.adapted) return '';
    const form = document.querySelector('#modal form');
    form.elements.grinder.value = adaptation.grinder;
    form.elements.grind.value = adaptation.grind;
    form.elements.grinder.dispatchEvent(new Event('input', { bubbles: true }));
    form.elements.grind.dispatchEvent(new Event('input', { bubbles: true }));
    return adaptation.notice;
  }
  function applyRecipe(id) {
    const brews = getBrews();
    const recipe = id === '__last'
      ? latestBrewForBean(brews, document.getElementById('brew-bean')?.value) || brews.slice().sort((a, b) => new Date(b.date) - new Date(a.date))[0] || getPreferences()
      : getRecipes().find((item) => item.id === id);
    if (!recipe) return;
    const linkedBean = recipe.beanId ? beanById(recipe.beanId) : null;
    if (linkedBean) document.getElementById('brew-bean').value = linkedBean.id;
    applyBrewParameters(recipe);
    const grinderNotice = id === '__last' ? '' : applyTemplateGrinder(recipe);
    const unavailable = recipe.beanId && !linkedBean;
    document.getElementById('brew-default-hint').textContent = grinderNotice
      ? `${unavailable ? '原適用豆款已封存或不存在，請選擇本次豆款。' : ''}${grinderNotice}`
      : unavailable ? '已套用參數；原適用豆款已封存或不存在，請選擇本次豆款'
        : id === '__last' ? '已沿用最近一次沖煮參數' : '已套用沖煮模板';
  }
  function mountForm(recipe) {
    setDialCleanup(mountBodumGrinderDial(document.querySelector('#modal [data-grinder-dial-host]'), document.querySelector('#brew-grinder'), document.querySelector('#brew-grind')));
    setTimerCleanup(mountBrewTimer(document.querySelector('.timer-card'), document.querySelector('#modal form'), recipe, getRecipes()));
  }
  function open(recipeId = '') {
    const recipes = getRecipes();
    const beans = activeBeans();
    const preferences = getPreferences();
    const recipe = recipes.find((item) => item.id === recipeId);
    const defaultBeanId = (recipe?.beanId && beanById(recipe.beanId) ? recipe.beanId : beans[0]?.id) || '';
    const parameters = resolveBrewDefaults({ brews: getBrews(), beanId: defaultBeanId, preferences, recipe });
    const beanPlaceholder = beans.length ? '' : '<option value="" disabled selected>請先新增或恢復咖啡豆</option>';
    const recipeHint = recipe?.beanId && getBeans().some((bean) => bean.id === recipe.beanId && bean.archivedAt)
      ? '已套用參數；原適用豆款已封存，請選擇本次豆款'
      : recipe ? '已套用沖煮模板' : latestBrewForBean(getBrews(), defaultBeanId) ? '已帶入這款豆上次的參數' : '使用基本設定預設值';
    setRatingState(5);
    openModal(renderBrewForm({ availableBeans: beans, recipes, defaultBeanId, beanPlaceholder, parameters, preferences, recipeHint, ratingValue: 5, sensoryDimensions, selectedRecipeId: recipeId }));
    if (recipe) {
      const notice = applyTemplateGrinder(recipe);
      if (notice) document.getElementById('brew-default-hint').textContent = notice;
    }
    mountForm(recipe);
    updateRatio();
  }
  function openDetails(id) {
    const brew = getBrews().find((item) => String(item.id) === String(id));
    if (!brew) return;
    const sameBean = (item) => brew.beanId ? item.beanId === brew.beanId : item.beanName === brew.beanName;
    const previous = getBrews().filter((item) => item.id !== brew.id && sameBean(item) && new Date(item.date) < new Date(brew.date)).sort((a, b) => new Date(b.date) - new Date(a.date))[0] || null;
    const hasCurrentRatings = hasSensoryRatings(brew);
    const hasPreviousRatings = hasSensoryRatings(previous);
    const comparison = hasCurrentRatings
      ? `<div class="radar-layout">${brewRadarSvg(brew, hasPreviousRatings ? previous : null)}<div class="radar-legend"><span><i class="radar-key current"></i>本次・${fmtLong(brew.date, getPreferences().timezone)}</span>${previous ? hasPreviousRatings ? `<span><i class="radar-key previous"></i>前次・${fmtLong(previous.date, getPreferences().timezone)}</span>` : '<span class="radar-note">前次紀錄尚無完整感官評分</span>' : '<span class="radar-note">尚無更早的同豆紀錄可比較</span>'}</div></div>`
      : '<div class="radar-empty">這筆較早的紀錄沒有完整的四項感官分數；後續新增的紀錄會提供風味雷達圖。</div>';
    const sensoryValues = hasCurrentRatings ? sensoryDimensions.map(([key, label]) => `<div><span>${label}</span><strong>${Number(brew[key])} <small>/ 5</small></strong></div>`).join('') : '';
    const tags = (brew.tags || []).map((tag) => `<span class="tag" title="${escapeHtml(flavorTagPath(tag))}">${escapeHtml(formatFlavorTag(tag))}</span>`).join('');
    openModal(renderBrewDetail({ brew, date: fmtLong(brew.date, getPreferences().timezone), clockTime: fmtTime(brew.date, getPreferences().timezone), ratio: ratio(brew.dose, brew.water), duration: formatDuration(brew.time), radar: comparison, sensoryValues, tags, hasPreviousComparison: Boolean(previous && hasPreviousRatings && hasCurrentRatings), weightUnit: getPreferences().weightUnit, temperatureUnit: getPreferences().temperatureUnit }));
  }
  function save(event, id = '') {
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    const existing = id ? getBrews().find((item) => String(item.id) === String(id)) : null;
    const bean = getBeans().find((item) => item.id === data.get('beanId'));
    const tags = collectFlavorTags({ customText: data.get('tags') || '', descriptors: data.getAll?.('sensoryDescriptors') || [] });
    const preferences = getPreferences();
    const record = { ...(existing || {}), id: existing?.id || `x${Date.now()}`, beanId: bean?.id || '', beanName: bean?.name || '', date: existing?.date || new Date().toISOString(), dose: fromWeightInput(data.get('dose'), preferences.weightUnit), water: fromWeightInput(data.get('water'), preferences.weightUnit), temp: fromTemperatureInput(data.get('temp'), preferences.temperatureUnit), grinder: String(data.get('grinder') || ''), grind: String(data.get('grind') || ''), dripper: String(data.get('dripper') || ''), time: readDuration(form), rating: getRating(), acidity: Number(data.get('acidity')), sweetness: Number(data.get('sweetness')), bitterness: Number(data.get('bitterness')), body: Number(data.get('body')), tags, note: String(data.get('note') || '') };
    const result = brewRecordService.save(record, { bean, existing });
    if (!result.ok) { if (result.reason === 'flavor-tags-limit') toast('風味標籤最多 10 項，每項請控制在 80 字內'); return; }
    void result.syncPromise;
    closeModal(); renderAll(); toast(existing ? '沖煮紀錄已更新' : '沖煮紀錄已保存'); navigate('history');
  }
  function edit(id) {
    const brew = getBrews().find((item) => String(item.id) === String(id));
    if (!brew) return;
    const rating = Math.min(5, Math.max(1, Number(brew.rating) || 5));
    setRatingState(rating);
    openModal(renderEditForm(brew, getBeans(), getPreferences(), rating));
  }
  function remove(id) {
    const brew = getBrews().find((item) => String(item.id) === String(id));
    if (!brew || !confirmDialog(`確定從 BrewLab 移除「${brew.beanName}」這筆沖煮紀錄？若登入同步，雲端會清除內容並僅保留最小版本標記，以防舊裝置重新建立；App 內沒有垃圾桶可直接還原。`)) return;
    const result = brewRecordService.remove(id);
    if (!result.ok) return;
    result.syncPromises.forEach((promise) => void promise);
    closeModal(); renderAll(); toast('沖煮紀錄已刪除；相關實驗已同步調整');
  }
  function setRating(value) {
    const rating = Math.max(1, Math.min(5, Number(value) || 1));
    setRatingState(rating);
    document.querySelectorAll('#rating-control [data-brew-rating]').forEach((button) => button.classList.toggle('selected', Number(button.dataset.brewRating) <= rating));
  }
  function onBeanChange(select) {
    if (select.value === '__new') {
      const cleanName = promptText('輸入咖啡豆名稱')?.trim();
      if (!cleanName) { select.value = ''; return; }
      const bean = { id: `b${Date.now()}`, name: cleanName, roaster: '', origin: '', process: '', roastLevel: '', roastDate: '', flavorNotes: '', note: '' };
      const result = catalogService.createBean(bean);
      if (!result.ok) { toast('咖啡豆資料無法保存'); select.value = ''; return; }
      void result.syncPromise;
      select.insertAdjacentHTML('afterbegin', `<option value="${escapeHtml(bean.id)}" selected>${escapeHtml(bean.name)}</option>`);
      select.value = bean.id; applyBrewParameters(getPreferences()); onBeanCreated(); return;
    }
    const previous = latestBrewForBean(getBrews(), select.value);
    applyBrewParameters(previous || getPreferences());
    document.getElementById('brew-recipe').value = '';
    document.getElementById('brew-default-hint').textContent = previous ? '已帶入這款豆上次的參數' : '這款豆尚無紀錄，使用基本設定預設值';
  }
  function bind() {
    if (bound) return;
    bound = true;
    const modal = document.getElementById('modal');
    modal?.addEventListener('click', (event) => {
      if (event.target.closest('[data-modal-close]')) { closeModal(); return; }
      const ratioButton = event.target.closest('[data-apply-ratio]');
      const ratioForm = ratioButton?.closest('[data-brew-form]');
      if (ratioButton && ratioForm?.elements.water && ratioForm.elements.dose) {
        const preferences = getPreferences();
        const targetWater = waterForTargetRatio(fromWeightInput(ratioForm.elements.dose.value, preferences.weightUnit), ratioButton.dataset.applyRatio);
        if (targetWater != null) {
          ratioForm.elements.water.value = toWeightInput(targetWater, preferences.weightUnit);
          ratioForm.elements.water.dispatchEvent(new Event('input', { bubbles: true }));
          ratioForm.elements.water.dispatchEvent(new Event('change', { bubbles: true }));
          updateRatio();
        }
        return;
      }
      const rating = event.target.closest('[data-brew-rating]');
      if (rating) setRating(rating.dataset.brewRating);
      const action = event.target.closest('[data-brewlab-action]');
      if (action?.dataset.brewlabAction === 'edit-brew') edit(action.dataset.recordId);
      if (action?.dataset.brewlabAction === 'delete-brew') remove(action.dataset.recordId);
    });
    modal?.addEventListener('input', (event) => {
      if (event.target.matches('[name="dose"], [name="water"]')) updateRatio();
      if (event.target.matches('.sensory-field input[type="range"]')) event.target.nextElementSibling.value = event.target.value;
    });
    modal?.addEventListener('change', (event) => {
      if (event.target.matches('#brew-bean')) onBeanChange(event.target);
      if (event.target.matches('#brew-recipe')) applyRecipe(event.target.value);
    });
    modal?.addEventListener('submit', (event) => {
      if (event.target.matches('[data-brew-form]')) save(event);
      else if (event.target.matches('[data-edit-brew-id]')) save(event, event.target.dataset.editBrewId);
    });
  }

  return Object.freeze({ bind, open, openDetails, applyRecipe, updateRatio, setRating, save, edit, remove });
}
