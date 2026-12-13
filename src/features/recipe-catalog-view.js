import { escapeHtml, ratio } from '../shared/format.js';
import { formatTemperature, formatWeight, fromTemperatureInput, fromWeightInput, temperatureInputBounds, toTemperatureInput, toWeightInput, weightInputStep } from '../shared/units.js';
import { localizeRecipeForDisplay } from './recipe-localization.js';

function durationLabel(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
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
  const links = references.map(item => `<a data-user-content href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)} ↗</a>`).join('');
  const steps = String(recipe.brewSteps || '').split(/\r?\n/).filter(Boolean).map(step => `<li data-user-content>${escapeHtml(step)}</li>`).join('');
  return `<details class="recipe-method"><summary>沖煮步驟與來源</summary>${steps ? `<ol class="recipe-steps">${steps}</ol>` : '<p class="recipe-source-note">尚未補充分段步驟。</p>'}${recipe.sourceNote ? `<p class="recipe-source-note" data-user-content>${escapeHtml(recipe.sourceNote)}</p>` : ''}<div class="recipe-sources">${links || '<span>自訂模板尚未附來源</span>'}</div></details>`;
}

function recipeBeanOptions(beans, recipe) {
  const activeBeans = beans.filter(bean => !bean.archivedAt);
  const selectedId = String(recipe?.beanId || '');
  const unavailable = selectedId && !activeBeans.some(bean => String(bean.id) === selectedId)
    ? beans.find(bean => String(bean.id) === selectedId)
    : null;
  const retainedOption = selectedId && !activeBeans.some(bean => String(bean.id) === selectedId)
    ? `<option data-user-content value="${escapeHtml(selectedId)}" selected>${escapeHtml(unavailable?.name || '原適用豆款')}（${unavailable ? '已封存' : '資料不存在'}）</option>`
    : '';
  const options = activeBeans.map(bean => `<option data-user-content value="${escapeHtml(bean.id)}" ${selectedId === String(bean.id) ? 'selected' : ''}>${escapeHtml(bean.name)}</option>`).join('');
  return `<option value="" ${selectedId ? '' : 'selected'}>通用模板</option>${retainedOption}${options}`;
}

export function renderRecipeFormFields(recipe, preferences, beans, renderDurationFields) {
  const values = recipe || {};
  const displayValues = localizeRecipeForDisplay(values);
  return `<div class="field full"><label>模板名稱 <span>必填</span></label><input name="name" maxlength="120" required ${displayValues.name ? `value="${escapeHtml(displayValues.name)}"` : 'placeholder="例如 清透明亮・V60"'}></div>${recipeParameterFields(values, preferences)}${renderDurationFields(values.time ?? preferences.time)}<div class="field"><label>濾杯</label><input name="dripper" maxlength="80" required value="${escapeHtml(displayValues.dripper || '')}" placeholder="例如 Hario V60"></div><div class="field"><label>適用豆款 <span>選填</span></label><select name="beanId">${recipeBeanOptions(beans, values)}</select></div><div class="field"><label>磨豆機 <span>選填</span></label><input name="grinder" maxlength="120" value="${escapeHtml(displayValues.grinder ?? preferences.grinder ?? '')}" placeholder="磨豆機名稱"></div><div class="field"><label>研磨設定 <span>選填</span></label><input name="grind" maxlength="120" value="${escapeHtml(displayValues.grind ?? preferences.grind ?? '')}" placeholder="刻度或描述"></div>${recipeSourceFields(displayValues)}`;
}

export function readRecipeForm(form, preferences, readDuration, originalRecipe = null) {
  const data = new FormData(form);
  const originalDisplay = originalRecipe ? localizeRecipeForDisplay(originalRecipe) : null;
  const normalizeText = (value) => String(value ?? '').replace(/\r\n?/g, '\n').trim();
  const textValue = (key) => {
    const value = normalizeText(data.get(key));
    return originalDisplay && normalizeText(originalDisplay[key]) === value ? String(originalRecipe[key] ?? '') : value;
  };
  return {
    name: textValue('name'),
    dose: fromWeightInput(data.get('dose'), preferences.weightUnit),
    water: fromWeightInput(data.get('water'), preferences.weightUnit),
    temp: fromTemperatureInput(data.get('temp'), preferences.temperatureUnit),
    time: readDuration(form),
    dripper: textValue('dripper'),
    beanId: String(data.get('beanId') || ''),
    grinder: textValue('grinder'),
    grind: textValue('grind'),
    brewSteps: textValue('brewSteps'),
    sourceTitle: textValue('sourceTitle'),
    sourceUrl: String(data.get('sourceUrl') || '').trim(),
    relatedSourceTitle: textValue('relatedSourceTitle'),
    relatedSourceUrl: String(data.get('relatedSourceUrl') || '').trim(),
    sourceNote: textValue('sourceNote')
  };
}

export function renderRecipeCards({ recipes, beans, preferences }) {
  const beanLabel = recipe => {
    const bean = beans.find(item => String(item.id) === String(recipe.beanId));
    return bean ? `<span data-user-content>${escapeHtml(bean.name)}${bean.archivedAt ? '（已封存）' : ''}</span>` : '通用模板';
  };
  return recipes.map(recipe => {
    const displayRecipe = localizeRecipeForDisplay(recipe);
    const id = escapeHtml(recipe.id);
    return `<article class="card recipe-card"><div class="bean-card-top"><span class="pill">${beanLabel(recipe)}</span><button class="btn btn-quiet btn-small" aria-label="編輯模板 ${escapeHtml(displayRecipe.name)}" data-brewlab-action="edit-recipe" data-record-id="${id}">編輯</button></div><h3 data-user-content>${escapeHtml(displayRecipe.name)}</h3><div class="sub" data-user-content>${escapeHtml(displayRecipe.dripper)}</div><div class="specs"><div>粉量<strong>${formatWeight(recipe.dose, preferences.weightUnit)}</strong></div><div>水量<strong>${formatWeight(recipe.water, preferences.weightUnit)}</strong></div><div>水溫<strong>${formatTemperature(recipe.temp, preferences.temperatureUnit)}</strong></div><div>粉水比<strong>1 : ${ratio(recipe.dose, recipe.water)}</strong></div><div>總時間<strong>${durationLabel(recipe.time)}</strong></div><div>研磨設定<strong data-user-content>${escapeHtml(displayRecipe.grind || '未設定')}</strong></div></div>${recipeReferences(displayRecipe)}<div class="recipe-foot"><button class="btn btn-light btn-small" data-brewlab-action="apply-recipe" data-record-id="${id}">套用模板</button><button class="btn btn-quiet btn-small" data-brewlab-action="simulate-recipe" data-record-id="${id}">手沖模擬</button></div></article>`;
  }).join('') || '<div class="empty">建立你的第一個模板。</div>';
}
