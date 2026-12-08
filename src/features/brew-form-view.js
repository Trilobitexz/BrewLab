import { escapeHtml, ratio } from '../shared/format.js';
import { temperatureInputBounds, toTemperatureInput, toWeightInput, weightInputStep } from '../shared/units.js';
import { renderBodumGrinderDial } from './bodum-grinder-dial.js';
import { customFlavorTags, renderSensoryDescriptorPicker } from './sensory-descriptor-picker.js';
import { renderDurationFields } from './duration-field-view.js';

function timerMarkup() {
  return `<div class="field full timer-field"><section class="timer-card" aria-label="吧台沖煮計時器"><header class="timer-header"><div class="timer-heading"><span class="timer-heading-icon" aria-hidden="true">◷</span><span class="timer-heading-copy"><small>BREW TIMER</small><strong>吧台沖煮計時器</strong><span>每圈 60 秒・模板分段提醒</span></span></div><span class="timer-state" data-timer-state aria-live="polite">待開始</span></header><p class="timer-status" data-timer-status aria-live="polite">開始後依模板步驟提示；結束時會將時間填入紀錄草稿。</p><div class="timer-stage"><svg class="timer-ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="timer-ring-track" cx="60" cy="60" r="48"></circle><circle class="timer-ring-progress" cx="60" cy="60" r="48" stroke-dasharray="301.593" stroke-dashoffset="301.593" data-timer-ring></circle></svg><div class="timer-core"><span class="timer-elapsed-label">已經過</span><output class="timer-display" data-timer-display aria-label="目前計時">0:00</output><button class="timer-center-action" type="button" data-timer-start aria-label="開始計時" aria-pressed="false"><span class="timer-action-icon" data-timer-icon aria-hidden="true">▶</span><span data-timer-action-label>開始計時</span></button><span class="timer-lap" data-timer-lap>第 1 圈 · 60 秒</span></div></div><section class="timer-stage-feedback" aria-label="下一段沖煮提示"><div class="timer-stage-copy"><span>沖煮進度</span><strong data-timer-stage-label aria-live="polite">尚未開始</strong><small data-timer-stage-countdown>開始後顯示下一段提醒</small></div><div class="timer-stage-track" role="progressbar" aria-label="目前沖煮階段進度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-timer-stage-progress><span data-timer-stage-fill></span></div></section><div class="timer-actions"><button class="btn btn-primary" type="button" data-timer-stop disabled>結束並帶入時間</button><button class="btn btn-quiet" type="button" data-timer-reset>重設</button><span class="timer-wake-indicator" data-wake-lock aria-live="polite">計時時避免休眠</span></div><ol class="timer-step-list" data-timer-steps hidden aria-label="模板分段注水步驟"></ol></section></div>`;
}

export function renderBrewForm({ availableBeans, recipes, defaultBeanId, beanPlaceholder, parameters, preferences, recipeHint, ratingValue, sensoryDimensions, selectedRecipeId }) {
  const beanOptions = availableBeans.map(bean => `<option value="${escapeHtml(bean.id)}" ${defaultBeanId === bean.id ? 'selected' : ''}>${escapeHtml(bean.name)}</option>`).join('');
  const recipeOptions = recipes.map(recipe => `<option value="${escapeHtml(recipe.id)}" ${recipe.id === selectedRecipeId ? 'selected' : ''}>${escapeHtml(recipe.name)}</option>`).join('');
  const weightUnit = preferences.weightUnit || 'g';
  const temperatureUnit = preferences.temperatureUnit || 'C';
  const temperatureBounds = temperatureInputBounds(temperatureUnit);
  const dose = parameters?.dose ?? preferences.dose ?? 15;
  const water = parameters?.water ?? preferences.water ?? 240;
  const temperature = parameters?.temp ?? preferences.temp ?? 92;
  const grinder = parameters?.grinder || preferences.grinder || '';
  const grind = parameters?.grind || preferences.grind || '';
  const weightMinimum = weightUnit === 'oz' ? '0.001' : '0.1';
  const flavorPicker = preferences.sensoryMode === 'advanced' ? renderSensoryDescriptorPicker(parameters?.tags) : '';
  const customTags = customFlavorTags(parameters?.tags).join('，');
  const sensoryInputs = sensoryDimensions.map(([key, label]) => `<div class="field sensory-field"><label for="sensory-${key}">${label}</label><div class="sensory-input"><input id="sensory-${key}" name="${key}" type="range" min="1" max="5" step="1" value="${parameters?.[key] ?? 3}"><output>${parameters?.[key] ?? 3}</output></div></div>`).join('');
  return `<div class="modal-head"><div><h2>記錄一杯新沖煮</h2><p>沿用熟悉的設定，開始這次的風味實驗。</p></div><button class="close" data-modal-close aria-label="關閉">×</button></div><form class="form" data-brew-form><div class="form-grid">
    <div class="field full"><label>咖啡豆 <span>必填</span></label><select name="beanId" id="brew-bean" required>${beanPlaceholder}${beanOptions}<option value="__new">＋ 快速新增豆款…</option></select></div>
    <div class="field full"><label>快速套用設定</label><select id="brew-recipe"><option value="">選擇沖煮模板…</option>${recipeOptions}<option value="__last">沿用此豆／上次參數</option></select><small class="field-hint" id="brew-default-hint">${recipeHint}</small></div>
    <div class="section-label">沖煮參數</div>
    <div class="field"><label>咖啡粉量 <span>${weightUnit}</span></label><input name="dose" type="number" step="${weightInputStep(weightUnit, 'dose')}" min="${weightMinimum}" value="${toWeightInput(dose, weightUnit)}" required></div>
    <div class="field"><label>總水量 <span>${weightUnit}</span></label><input name="water" type="number" step="${weightInputStep(weightUnit, 'water')}" min="${weightUnit === 'oz' ? '0.001' : '1'}" value="${toWeightInput(water, weightUnit)}" required></div>
    <div class="field"><label>粉水比 <span>自動計算</span></label><div class="ratio-box" id="ratio-value">1 : ${ratio(dose, water)}</div><div class="ratio-tools"><span>依目前粉量快速試算總水量</span><div class="ratio-presets" role="group" aria-label="套用常見粉水比">${[15, 16, 17].map(target => `<button class="ratio-preset" type="button" data-apply-ratio="${target}" aria-label="套用粉水比 1 比 ${target}">1 : ${target}<small data-ratio-water>${target} × 粉量</small></button>`).join('')}</div></div></div>
    <div class="field"><label>水溫 <span>°${temperatureUnit}</span></label><input name="temp" type="number" min="${temperatureBounds.min}" max="${temperatureBounds.max}" step="${temperatureBounds.step}" value="${toTemperatureInput(temperature, temperatureUnit)}" required></div>
    <div class="field"><label>濾杯</label><input name="dripper" list="dripper-list" maxlength="80" value="${escapeHtml(parameters?.dripper || preferences.dripper)}" required><datalist id="dripper-list"><option>Hario V60</option><option>Kalita Wave</option><option>Origami</option><option>April Brewer</option><option>Melitta 梯形濾杯</option><option>三孔梯形濾杯</option><option>Clever Dripper 聰明濾杯</option></datalist></div>
    ${renderDurationFields(parameters?.time ?? preferences.time ?? 165)}
    ${timerMarkup()}
    <div class="field full"><label for="brew-grinder">磨豆機 <span>選填</span></label><input id="brew-grinder" name="grinder" maxlength="120" value="${escapeHtml(grinder)}" placeholder="輸入磨豆機型號"></div>
    <div class="field full"><label for="brew-grind">研磨設定 <span>選填</span></label><input id="brew-grind" name="grind" maxlength="120" value="${escapeHtml(grind)}" placeholder="例如 6/12 參考位置、中細"></div>
    <div class="field full grinder-dial-field" data-grinder-dial-host hidden>${renderBodumGrinderDial()}</div>
    <div class="section-label">品飲結果</div>
    <div class="field"><label>個人喜好評分 <span>1 不喜歡 · 5 很喜歡</span></label><div class="rating-control" id="rating-control">${[1, 2, 3, 4, 5].map(value => `<button type="button" class="${value <= ratingValue ? 'selected' : ''}" data-brew-rating="${value}" aria-label="${value} 分">★</button>`).join('')}</div></div>
    <div class="section-label">感受強度（個人自評） <span>1（低）到 5（高）</span></div>${sensoryInputs}
    ${flavorPicker}
    <div class="field"><label>${flavorPicker ? '其他風味描述' : '風味標籤'} <span>選填</span></label><input name="tags" maxlength="900" value="${escapeHtml(customTags)}" placeholder="最多 10 項，例如 水蜜桃、茉莉"></div>
    <div class="field full"><label>品飲筆記 <span>選填</span></label><textarea name="note" maxlength="3000" placeholder="記下這杯的風味、口感或下次想嘗試的調整…"></textarea></div>
  </div><div class="modal-actions"><button type="button" class="btn btn-light" data-modal-close>取消</button><button class="btn btn-primary">保存沖煮紀錄　→</button></div></form>`;
}
