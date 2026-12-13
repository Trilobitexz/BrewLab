import { escapeHtml } from '../shared/format.js';
import { translateText } from './i18n.js';
import { localizeRecipeForDisplay, localizeRecipeText } from './recipe-localization.js';

const CLIP_PATH = 'sim-dripper-clip';
const CONE_SHAPE = 'M92 96h136l-31 97h-74Z';
const FLAT_SHAPE = 'M88 96h144l-19 82q-3 15-18 15h-70q-15 0-18-15Z';
const ORIGAMI_SHAPE = 'M89 96h142l-28 97h-86Z';

function timestampSeconds(line) {
  const match = line.match(/(?:^|\s)(\d{1,2}):(\d{2})(?=\s|[｜|]|$)/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function amountInGrams(line) {
  const match = line.match(/(\d+(?:\.\d+)?)\s*(?:g|ml)\b/i);
  return match ? Number(match[1]) : null;
}

function targetsInGrams(line) {
  const targets = [];
  for (const match of line.matchAll(/(?:累計\s*(?:至)?|至\s*(?:累計\s*)?)(\d+(?:\.\d+)?)\s*(?:g|ml)\b/gi)) {
    targets.push({ index: match.index, value: Number(match[1]) });
    let cursor = match.index + match[0].length;
    while (cursor < line.length) {
      const continuation = line.slice(cursor).match(/^\s*[、,，及和]\s*(\d+(?:\.\d+)?)\s*(?:g|ml)\b/i);
      if (!continuation) break;
      targets.push({ index: cursor + continuation[0].length, value: Number(continuation[1]) });
      cursor += continuation[0].length;
    }
  }
  return targets.sort((a, b) => a.index - b.index)
    .filter((target, index, all) => index === 0 || target.value !== all[index - 1].value)
    .map(target => target.value);
}

function valveStateInText(text) {
  if (/關閥|關閉閥|閉閥|闔上|close\s+valve/i.test(text)) return 'closed';
  if (/開閥|重新開|打開閥|保持開|open\s+valve/i.test(text)) return 'open';
  return null;
}

function parseRecipeSteps(recipe) {
  const totalWater = Math.max(1, Number(recipe.water) || 240);
  const lines = String(recipe.brewSteps || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) {
    const first = Math.round(totalWater * .3);
    const second = Math.round(totalWater * .35);
    return {
      estimated: true,
      steps: [
        { text: `第一段示意注水 ${first} g`, time: null, target: first, amount: first, valveState: null },
        { text: `第二段示意注水 ${second} g`, time: null, target: first + second, amount: second, valveState: null },
        { text: `最後一段示意注水 ${totalWater - first - second} g`, time: null, target: totalWater, amount: totalWater - first - second, valveState: null }
      ]
    };
  }

  let cumulative = 0;
  const steps = [];
  for (const text of lines) {
    const directTargets = targetsInGrams(text);
    const segmentAmount = amountInGrams(text);
    const time = timestampSeconds(text);
    const valveState = valveStateInText(text);
    if (directTargets.length) {
      directTargets.forEach((directTarget, index) => {
        const target = Math.min(totalWater, Math.max(cumulative, directTarget));
        const amount = target - cumulative;
        if (amount <= 0) return;
        cumulative = target;
        steps.push({ text: directTargets.length > 1 ? `第 ${index + 1} 次注水｜${text}` : text, time, target, amount, valveState });
      });
      continue;
    }
    const target = Math.min(totalWater, cumulative + (segmentAmount ?? 0));
    const amount = target - cumulative;
    cumulative = target;
    steps.push({ text, time, target, amount, valveState });
  }
  if (cumulative < totalWater - .5) {
    const amount = Math.round((totalWater - cumulative) * 10) / 10;
    steps.push({ text: `補足至模板總水量 ${totalWater} g（示意）`, time: null, target: totalWater, amount, valveState: null });
  }
  return { estimated: false, steps };
}

function inferProfile(recipe) {
  const source = `${recipe.name || ''} ${recipe.dripper || ''} ${recipe.brewSteps || ''}`.toLocaleLowerCase();
  const immersion = /switch|clever|浸泡|浸漬|開閥|關閥|immersion/.test(source);
  const flat = /kalita|wave|平底|flat|melitta|梯形|april/.test(source);
  const origami = /origami/.test(source);
  const method = immersion ? 'immersion' : flat ? 'flat' : /4\s*[:：]\s*6|粕谷/.test(source) ? 'ratio' : 'pour-over';
  const shape = immersion ? 'cone' : flat ? 'flat' : origami ? 'origami' : 'cone';
  const labels = {
    immersion: '閥控浸泡',
    flat: '平底脈衝注水',
    ratio: '4:6 分段比例',
    'pour-over': '分段手沖'
  };
  const drainFraction = immersion ? .76 : flat ? .72 : .68;
  return { method, shape, label: labels[method], drainFraction, immersion };
}

function shapePath(shape) {
  if (shape === 'flat') return FLAT_SHAPE;
  if (shape === 'origami') return ORIGAMI_SHAPE;
  return CONE_SHAPE;
}

function flowStyleForStep(step, profile) {
  const text = step.text || '';
  if (/大水柱|大水流|粗水柱/.test(text)) return { type: 'strong', rate: 225, width: 8 };
  if (/細水柱|細水流|小水柱/.test(text)) return { type: 'fine', rate: 92, width: 3 };
  if (/中心|中央/.test(text)) return { type: 'center', rate: 130, width: 5 };
  if (/繞圈|畫圈|螺旋/.test(text)) return { type: 'spiral', rate: 115, width: 4 };
  if (profile.method === 'immersion') return { type: 'center', rate: 135, width: 5 };
  if (profile.method === 'flat') return { type: 'pulse', rate: 170, width: 6 };
  if (profile.method === 'ratio') return { type: 'pulse', rate: 145, width: 5 };
  return { type: 'spiral', rate: 130, width: 4 };
}

function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return '依步驟操作';
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function renderBrewSimulation(recipe) {
  const { estimated, steps } = parseRecipeSteps(recipe);
  const profile = inferProfile(recipe);
  const filterShape = shapePath(profile.shape);
  const displayRecipe = localizeRecipeForDisplay(recipe);
  const stepMarkup = steps.map((step, index) => `<li data-sim-step="${index}"><span class="sim-step-number">${index + 1}</span><span class="sim-step-copy"><strong>${escapeHtml(localizeRecipeText(step.text, recipe))}</strong><small>${escapeHtml(formatTime(step.time))}${step.amount > 0 ? `　·　${translateText('注入')} ${step.amount} g　·　${translateText('累計')} ${step.target} g` : ''}</small></span></li>`).join('');
  const ratio = Number(recipe.dose) > 0 ? (Number(recipe.water) / Number(recipe.dose)).toFixed(1) : '—';
  const valveDisplay = profile.immersion ? '' : ' hidden';
  return `<div class="modal-head"><div><div class="eyebrow">${translateText('手沖模擬視圖')}</div><h2>${translateText('手沖沖煮模擬')}</h2><p><span data-user-content>${escapeHtml(displayRecipe.name)}</span>　·　<span data-user-content>${escapeHtml(displayRecipe.dripper || translateText('未指定濾杯'))}</span></p></div><button class="close" onclick="closeModal()" aria-label="關閉模擬">×</button></div><section class="brew-simulator" id="brew-simulation" data-sim-method="${profile.method}" data-sim-shape="${profile.shape}"><div class="sim-params"><span>${translateText('沖法：')}${translateText(profile.label)}</span><span>${Number(recipe.dose) || 0} ${translateText('g 粉')}</span><span>${Number(recipe.water) || 0} ${translateText('g 水')}</span><span>${recipe.temp || '—'} °C</span><span>1 : ${ratio}</span></div><p class="sim-caveat">${estimated ? translateText('此模板沒有分段步驟，以下以三段比例示意注水，並非原始配方。') : translateText('依此模板的濾杯、沖法、分段注水與總水量調整演示；水位和滴濾速度是視覺示意，不代表實際萃取。時間標記供參考，演示速度依水量調整。')}</p><div class="sim-layout"><div class="sim-visual-column"><div class="sim-visual" data-sim-visual data-sim-valve-state="open"><svg class="sim-brew-svg" viewBox="0 0 320 300" role="img" aria-labelledby="sim-svg-title sim-svg-desc"><title id="sim-svg-title">${translateText('依沖法變化的咖啡注水動畫')}</title><desc id="sim-svg-desc">${translateText('咖啡水柱流入對應濾杯，依模板水量改變水位並滴入分享壺。')}</desc><g class="sim-kettle-group" data-sim-kettle><path class="sim-kettle" d="M27 36h62l14 20-15 13H42L27 56Z"/><path class="sim-kettle-spout" d="m91 43 39 9-10 14-33-3"/></g><path class="sim-pour-stream" data-sim-stream d="M126 67 C132 80 143 89 153 105"/><circle class="sim-pour-bead" cx="153" cy="108" r="2.5"/><path class="sim-dripper" data-sim-dripper d="${filterShape}"/><g clip-path="url(#${CLIP_PATH})"><path d="${filterShape}" fill="#f5f0e5"/><rect data-sim-water x="105" y="193" width="110" height="0" rx="3"/><ellipse class="sim-water-surface" data-sim-water-surface cx="160" cy="193" rx="54" ry="2.5"/></g><defs><clipPath id="${CLIP_PATH}"><path data-sim-clip-shape d="${filterShape}"/></clipPath></defs><path class="sim-coffee-bed" d="M127 181h66l-7 13h-52Z"/><ellipse class="sim-drop" data-sim-drop cx="160" cy="205" rx="4" ry="7"/><path class="sim-server" d="M91 225h138l-10 55H101Z"/><path class="sim-server-handle" d="M229 237h18q14 0 14 14t-14 14h-20"/><rect class="sim-server-coffee" data-sim-coffee x="103" y="273" width="114" height="0" rx="2"/><path class="sim-server-mark" d="M111 239h97"/><g class="sim-valve" data-sim-valve${valveDisplay}><path class="sim-valve-rod" d="M154 192v13"/><circle class="sim-valve-seat" cx="160" cy="204" r="8"/><path class="sim-valve-handle" d="M160 205v8h18"/><circle class="sim-valve-indicator" cx="180" cy="213" r="4"/></g><text class="sim-label" x="160" y="294" text-anchor="middle">${translateText('分享壺')}</text></svg><div class="sim-stage-status" data-sim-status aria-live="polite">${translateText('準備開始，依序預演每一段注水。')}</div><div class="sim-valve-status" data-sim-valve-status${valveDisplay}>${translateText('閥門：開啟')}</div></div><div class="sim-water-meter"><div><span>${translateText('累計注水')}</span><strong data-sim-water-label>0 / ${Number(recipe.water) || 0} g</strong></div><div class="sim-meter-track" role="progressbar" aria-label="${translateText('累計模擬注水量')}" aria-valuemin="0" aria-valuemax="${Number(recipe.water) || 0}" aria-valuenow="0"><span data-sim-meter></span></div></div><div class="sim-controls"><button class="btn btn-primary" type="button" data-sim-next>${translateText('注入第一段')}</button><button class="btn btn-light" type="button" data-sim-auto>${translateText('自動演示')}</button><button class="btn btn-quiet" type="button" data-sim-reset>${translateText('重播')}</button></div></div><div class="sim-step-panel"><div class="sim-panel-heading"><div><div class="eyebrow">${translateText('步驟進度')}</div><h3>${translateText('注水步驟')}</h3></div><span class="pill" data-sim-step-count>1 / ${steps.length}</span></div><ol class="sim-step-list">${stepMarkup}</ol></div></div></section>`;
}

export function mountBrewSimulation(root, recipe) {
  const { steps } = parseRecipeSteps(recipe);
  const profile = inferProfile(recipe);
  const totalWater = Math.max(1, Number(recipe.water) || 240);
  const visual = root.querySelector('[data-sim-visual]');
  const status = root.querySelector('[data-sim-status]');
  const waterLabel = root.querySelector('[data-sim-water-label]');
  const meter = root.querySelector('[data-sim-meter]');
  const progressbar = root.querySelector('[role="progressbar"]');
  const stepCount = root.querySelector('[data-sim-step-count]');
  const nextButton = root.querySelector('[data-sim-next]');
  const autoButton = root.querySelector('[data-sim-auto]');
  const resetButton = root.querySelector('[data-sim-reset]');
  const waterRect = root.querySelector('[data-sim-water]');
  const waterSurface = root.querySelector('[data-sim-water-surface]');
  const coffeeRect = root.querySelector('[data-sim-coffee]');
  const stream = root.querySelector('[data-sim-stream]');
  const valveStatus = root.querySelector('[data-sim-valve-status]');
  const listItems = [...root.querySelectorAll('[data-sim-step]')];
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let stepIndex = 0;
  let poured = 0;
  let heldWater = 0;
  let collected = 0;
  let valveState = 'open';
  let running = false;
  let animating = false;
  let autoTimeout = 0;
  let animationFrame = 0;

  const updateFluid = (held, served) => {
    const filterHeight = held > 0 ? Math.min(70, Math.max(3, held / totalWater * 86)) : 0;
    waterRect.setAttribute('height', String(filterHeight));
    waterRect.setAttribute('y', String(193 - filterHeight));
    waterSurface.setAttribute('cy', String(193 - filterHeight));
    const serverHeight = served > 0 ? Math.min(40, served / totalWater * 46) : 0;
    coffeeRect.setAttribute('y', String(273 - serverHeight));
    coffeeRect.setAttribute('height', String(serverHeight));
  };
  const updateMeters = (currentPoured = poured) => {
    const percentage = Math.min(100, currentPoured / totalWater * 100);
    waterLabel.textContent = `${Number(currentPoured.toFixed(1))} / ${totalWater} g`;
    meter.style.width = `${percentage}%`;
    progressbar.setAttribute('aria-valuenow', String(Math.round(currentPoured)));
  };
  const animatePhase = (duration, onProgress, onComplete) => {
    if (reduceMotion || duration <= 0) {
      onProgress(1);
      onComplete();
      return;
    }
    const startedAt = window.performance.now();
    const frame = now => {
      const rawProgress = Math.min(1, (now - startedAt) / duration);
      const easedProgress = rawProgress * rawProgress * (3 - 2 * rawProgress);
      onProgress(easedProgress);
      if (rawProgress < 1) {
        animationFrame = window.requestAnimationFrame(frame);
      } else {
        animationFrame = 0;
        onComplete();
      }
    };
    animationFrame = window.requestAnimationFrame(frame);
  };
  const updateValve = state => {
    if (!profile.immersion) return;
    valveState = state;
    visual.dataset.simValveState = state;
    valveStatus.textContent = `${translateText('閥門：')}${translateText(state === 'closed' ? '關閉・浸泡中' : '開啟・滴濾中')}`;
  };
  const stopAuto = () => {
    clearTimeout(autoTimeout);
    autoTimeout = 0;
    running = false;
    autoButton.textContent = translateText('自動演示');
  };
  const updateSteps = () => {
    listItems.forEach((item, index) => {
      item.classList.toggle('is-current', index === stepIndex && stepIndex < steps.length);
      item.classList.toggle('is-done', index < stepIndex);
      item.setAttribute('aria-current', index === stepIndex && stepIndex < steps.length ? 'step' : 'false');
    });
    if (stepIndex >= steps.length) {
      stepCount.textContent = translateText(`${steps.length} / ${steps.length} 完成`);
      nextButton.textContent = translateText('模擬完成');
      nextButton.disabled = true;
      status.textContent = `${translateText('預演完成，累計注水')} ${Number(poured.toFixed(1))} g.`;
      stopAuto();
      return;
    }
    stepCount.textContent = `${stepIndex + 1} / ${steps.length}`;
    const step = steps[stepIndex];
    nextButton.textContent = step.amount > 0 ? translateText(`注入第 ${stepIndex + 1} 段（${Number(step.amount.toFixed(1))} g）`) : translateText(`進行第 ${stepIndex + 1} 步`);
    nextButton.disabled = false;
    status.textContent = `${translateText('下一步：')} ${localizeRecipeText(step.text, recipe)}`;
  };
  const continueSequence = () => {
    if (running && stepIndex < steps.length) autoTimeout = window.setTimeout(advance, 220);
  };
  const advance = () => {
    if (animating || stepIndex >= steps.length) return;
    const step = steps[stepIndex];
    const amount = Math.max(0, Math.min(step.amount, totalWater - poured));
    const flow = flowStyleForStep(step, profile);
    const nextValveState = step.valveState || valveState;
    const beforeHeld = Math.min(totalWater, heldWater + amount);
    let drained = 0;
    let afterHeld = beforeHeld;
    if (profile.immersion && nextValveState === 'closed') {
      drained = 0;
    } else if (profile.immersion && nextValveState === 'open') {
      drained = beforeHeld;
      afterHeld = 0;
    } else {
      drained = amount * profile.drainFraction;
      afterHeld = Math.max(0, beforeHeld - drained);
    }
    const afterCollected = collected + drained;
    const afterPoured = poured + amount;
    const pourDuration = amount > 0 ? Math.min(2_100, Math.max(520, 280 + amount / flow.rate * 1_000)) : 220;
    const drainDuration = drained > 0 ? Math.min(1_300, Math.max(360, 300 + drained / totalWater * 900)) : 240;

    if (amount > 0) {
      visual.classList.add('is-pouring');
      visual.classList.remove('is-dripping', 'is-draining');
      root.dataset.simFlow = flow.type;
      stream.setAttribute('d', flow.type === 'spiral'
        ? 'M126 67 C128 79 151 83 142 94 C136 101 149 106 153 112'
        : flow.type === 'center'
          ? 'M126 67 C135 80 145 92 153 112'
          : 'M126 67 C132 82 143 96 153 112');
      stream.style.strokeWidth = `${flow.width}px`;
      visual.style.setProperty('--sim-drip-period', `${Math.max(240, 900 - drained / totalWater * 500)}ms`);
      status.textContent = `${translateText('注水中：')} ${Number(amount.toFixed(1))} g${profile.immersion && nextValveState === 'closed' ? `, ${translateText('準備浸泡')}` : ''}`;
    } else {
      status.textContent = `${translateText('停留或等待：')} ${localizeRecipeText(step.text, recipe)}`;
    }
    updateMeters();
    if (profile.immersion) updateValve(nextValveState);
    animating = true;
    nextButton.disabled = true;
    animatePhase(pourDuration, progress => {
      const currentHeld = heldWater + (beforeHeld - heldWater) * progress;
      updateFluid(currentHeld, collected);
      updateMeters(poured + amount * progress);
    }, () => {
      visual.classList.remove('is-pouring');
      if (drained > 0) visual.classList.add('is-dripping', 'is-draining');
      status.textContent = amount <= 0 ? localizeRecipeText(step.text, recipe) : drained > 0 ? translateText('滴濾中，液面逐漸下降。') : localizeRecipeText(step.text, recipe);
      animatePhase(drainDuration, progress => {
        const currentHeld = beforeHeld + (afterHeld - beforeHeld) * progress;
        const currentCollected = collected + (afterCollected - collected) * progress;
        updateFluid(currentHeld, currentCollected);
      }, () => {
        visual.classList.remove('is-dripping', 'is-draining');
        poured = afterPoured;
        heldWater = afterHeld;
        collected = afterCollected;
        updateMeters();
        valveState = nextValveState;
        animating = false;
        stepIndex += 1;
        updateSteps();
        continueSequence();
      });
    });
  };
  const toggleAuto = () => {
    if (running) {
      stopAuto();
      status.textContent = translateText('自動演示已暫停。');
      return;
    }
    if (stepIndex >= steps.length) return;
    running = true;
    autoButton.textContent = translateText('暫停演示');
    advance();
  };
  const reset = () => {
    stopAuto();
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    visual.classList.remove('is-pouring', 'is-dripping', 'is-draining');
    root.dataset.simFlow = '';
    animating = false;
    stepIndex = 0;
    poured = 0;
    heldWater = 0;
    collected = 0;
    updateFluid(0, 0);
    updateMeters();
    if (profile.immersion) updateValve('open');
    updateSteps();
  };

  nextButton.addEventListener('click', advance);
  autoButton.addEventListener('click', toggleAuto);
  resetButton.addEventListener('click', reset);
  updateFluid(0, 0);
  updateMeters();
  updateSteps();
  return () => {
    stopAuto();
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    nextButton.removeEventListener('click', advance);
    autoButton.removeEventListener('click', toggleAuto);
    resetButton.removeEventListener('click', reset);
  };
}
