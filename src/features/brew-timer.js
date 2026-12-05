import { escapeHtml } from '../shared/format.js';

export function parseBrewSteps(text = '', totalTimeSeconds = 180) {
  const lines = String(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return [{ at: 30, water: null, label: '悶蒸完成，開始後續注水', estimated: true }];
  const parsed = lines.map((label, index) => {
    const clock = label.match(/(?:^|\D)(\d{1,2}):(\d{2})(?:\D|$)/);
    const wait = label.match(/(?:等待|悶蒸|浸泡)(?:[^0-9]{0,16})?(?:約)?\s*(\d+)\s*秒/);
    const cumulative = label.match(/(?:累計|至|到)\s*(\d+(?:\.\d+)?)\s*(?:g|克|ml|毫升)/i);
    const amount = label.match(/(?:注水|倒入|注入)(?:至)?\s*(\d+(?:\.\d+)?)\s*(?:g|克|ml|毫升)/i);
    return {
      label,
      index,
      explicitAt: clock ? Number(clock[1]) * 60 + Number(clock[2]) : null,
      waitSeconds: wait ? Number(wait[1]) : null,
      water: cumulative ? Number(cumulative[1]) : amount ? Number(amount[1]) : null,
      cumulative: Boolean(cumulative),
      estimated: false
    };
  });
  parsed.forEach((step, index) => {
    if (step.explicitAt != null) return;
    if (step.waitSeconds != null) {
      const prior = [...parsed.slice(0, index)].reverse().find((item) => item.at != null || item.explicitAt != null);
      step.at = (prior?.at ?? prior?.explicitAt ?? 0) + step.waitSeconds;
      return;
    }
    const before = [...parsed.slice(0, index)].reverse().find((item) => item.explicitAt != null);
    const after = parsed.slice(index + 1).find((item) => item.explicitAt != null);
    const total = Math.max(30, Number(totalTimeSeconds) || 180);
    const low = before?.explicitAt ?? 0;
    const high = after?.explicitAt ?? total;
    const nextIndex = after?.index ?? parsed.length;
    const span = nextIndex - (before?.index ?? -1);
    step.at = Math.round(low + (high - low) * (index - (before?.index ?? -1)) / span);
    step.estimated = true;
  });
  let previousAt = 0, previousWater = 0;
  return parsed.map((step, index) => {
    const at = Math.max(previousAt, Math.max(0, Math.floor(Number(step.at ?? step.explicitAt) || 0)));
    previousAt = at;
    const water = step.water == null ? null : step.cumulative ? step.water : previousWater + step.water;
    if (water != null) previousWater = water;
    return { at, water, label: step.label, estimated: step.estimated, index };
  });
}
function formatTimer(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function mountBrewTimer(root, form, recipe = null, recipeLibrary = []) {
  if (!root || !form) return () => {};
  const display = root.querySelector('[data-timer-display]');
  const status = root.querySelector('[data-timer-status]');
  const startButton = root.querySelector('[data-timer-start]');
  const stopButton = root.querySelector('[data-timer-stop]');
  const resetButton = root.querySelector('[data-timer-reset]');
  const wakeButton = root.querySelector('[data-wake-lock]');
  const stepsList = root.querySelector('[data-timer-steps]');
  const ring = root.querySelector('[data-timer-ring]');
  const lapDisplay = root.querySelector('[data-timer-lap]');
  const actionLabel = root.querySelector('[data-timer-action-label]');
  const actionIcon = root.querySelector('[data-timer-icon]');
  const timerState = root.querySelector('[data-timer-state]');
  const ringCircumference = 2 * Math.PI * 48;
  let steps = parseBrewSteps(recipe?.brewSteps || '', recipe?.time);
  let startedAt = 0, elapsedBeforePause = 0, intervalId = 0, running = false, finished = false, wakeLock = null, lastStep = -1;
  if (stepsList && recipe?.brewSteps) {
    stepsList.innerHTML = steps.map((step, index) => `<li data-timer-step="${index}"><span>${formatTimer(step.at)}${step.estimated ? ' 約' : ''}</span><span>${step.water == null ? '依步驟' : `累計 ${step.water} g`} · ${escapeHtml(step.label)}</span></li>`).join('');
    stepsList.hidden = false;
  }
  stopButton.disabled = true;

  const elapsedSeconds = () => Math.floor((elapsedBeforePause + (running ? performance.now() - startedAt : 0)) / 1000);
  const currentStepIndex = (seconds) => steps.reduce((found, step, index) => seconds >= step.at ? index : found, -1);
  async function holdScreenAwake() {
    if (!running || document.visibilityState === 'hidden' || wakeLock) return;
    if (!navigator.wakeLock?.request) { if (wakeButton) wakeButton.textContent = '此瀏覽器不支援防休眠'; return; }
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!running) { await lock.release(); return; }
      wakeLock = lock;
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
    catch { if (wakeButton) wakeButton.textContent = '螢幕防休眠不可用'; }
  }
  function releaseScreenLock() { if (wakeLock) { void wakeLock.release().catch(() => {}); wakeLock = null; } }
  const paint = () => {
    const seconds = elapsedSeconds();
    display.textContent = formatTimer(seconds);
    if (ring) ring.style.strokeDashoffset = String(ringCircumference * (1 - (seconds % 60) / 60));
    if (lapDisplay) lapDisplay.textContent = `第 ${Math.floor(seconds / 60) + 1} 圈 · 60 秒／圈`;
    if (actionLabel) actionLabel.textContent = running ? '暫停計時' : seconds > 0 ? '繼續計時' : '開始計時';
    if (actionIcon) actionIcon.textContent = running ? 'Ⅱ' : '▶';
    if (timerState) timerState.textContent = running ? '計時中' : finished ? '已完成' : seconds > 0 ? '已暫停' : '待開始';
    startButton.setAttribute('aria-label', running ? '暫停計時' : seconds > 0 ? '繼續計時' : '開始計時');
    startButton.setAttribute('aria-pressed', String(running));
    root.classList.toggle('is-running', running);
    const stepIndex = currentStepIndex(seconds);
    if (stepsList) {
      stepsList.querySelectorAll('[data-timer-step]').forEach((item) => {
        const index = Number(item.dataset.timerStep);
        item.classList.toggle('is-current', index === stepIndex);
        item.classList.toggle('is-done', index < stepIndex);
      });
    }
    if (running && stepIndex > lastStep && stepIndex >= 0) {
      lastStep = stepIndex;
      const step = steps[stepIndex];
      status.textContent = `${step.water == null ? '' : `目標累計 ${step.water} g · `}${step.label}${step.estimated ? '（時間為估算）' : ''}`;
      if (navigator.vibrate) navigator.vibrate(35);
    } else if (!running && seconds === 0) status.textContent = recipe?.brewSteps ? '開始後依模板步驟提示；結束時會將時間填入紀錄草稿。' : '30 秒提醒悶蒸完成；結束後會將時間填入紀錄草稿。';
    else if (running && stepIndex < 0) status.textContent = '計時中；準備開始模板第一段。';
    if (wakeButton) wakeButton.textContent = wakeLock ? '螢幕保持亮起' : navigator.wakeLock?.request ? '計時時避免休眠' : '此瀏覽器不支援防休眠';
  };
  const start = () => {
    if (running) {
      elapsedBeforePause += performance.now() - startedAt;
      running = false;
      clearInterval(intervalId); intervalId = 0; releaseScreenLock();
    } else {
      startedAt = performance.now(); running = true; finished = false; stopButton.disabled = false;
      intervalId = window.setInterval(paint, 200);
      void holdScreenAwake();
    }
    paint();
  };
  const stop = () => {
    const seconds = elapsedSeconds();
    clearInterval(intervalId); intervalId = 0; running = false; finished = true; releaseScreenLock(); stopButton.disabled = true;
    const minutes = form.elements.timeMinutes, remainder = form.elements.timeSeconds;
    if (minutes && remainder) {
      minutes.value = Math.floor(seconds / 60); remainder.value = seconds % 60;
      minutes.dispatchEvent(new Event('input', { bubbles: true })); remainder.dispatchEvent(new Event('input', { bubbles: true }));
    }
    elapsedBeforePause = seconds * 1000; paint();
    status.textContent = `已把 ${formatTimer(seconds)} 填入沖煮紀錄草稿；檢查內容後即可保存。`;
    form.dispatchEvent(new CustomEvent('brew-timer-finish', { bubbles: true, detail: { seconds } }));
  };
  const reset = () => {
    clearInterval(intervalId); intervalId = 0; running = false; finished = false; releaseScreenLock(); elapsedBeforePause = 0; lastStep = -1;
    stopButton.disabled = true; paint();
  };
  const recipeSelect = form.querySelector('#brew-recipe');
  const onRecipeChange = () => {
    if (running) return;
    const selected = recipeSelect?.value;
    const nextRecipe = selected && selected !== '__last' ? recipeLibrary.find((item) => String(item.id) === selected) : null;
    steps = parseBrewSteps(nextRecipe?.brewSteps || '', nextRecipe?.time);
    lastStep = -1;
    if (stepsList) {
      stepsList.innerHTML = nextRecipe?.brewSteps ? steps.map((step, index) => `<li data-timer-step="${index}"><span>${formatTimer(step.at)}${step.estimated ? ' 約' : ''}</span><span>${step.water == null ? '依步驟' : `累計 ${step.water} g`} · ${escapeHtml(step.label)}</span></li>`).join('') : '';
      stepsList.hidden = !nextRecipe?.brewSteps;
    }
    paint();
  };
  const onVisibility = () => { if (document.visibilityState === 'visible') void holdScreenAwake(); };
  startButton.addEventListener('click', start); stopButton.addEventListener('click', stop); resetButton.addEventListener('click', reset);
  recipeSelect?.addEventListener('change', onRecipeChange);
  document.addEventListener('visibilitychange', onVisibility); paint();
  return () => {
    clearInterval(intervalId); releaseScreenLock();
    startButton.removeEventListener('click', start); stopButton.removeEventListener('click', stop); resetButton.removeEventListener('click', reset);
    recipeSelect?.removeEventListener('change', onRecipeChange);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
