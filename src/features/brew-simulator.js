import { escapeHtml } from '../shared/format.js';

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
  return targets.sort((a, b) => a.index - b.index).filter((target, index, all) => index === 0 || target.value !== all[index - 1].value).map(target => target.value);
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
        { text: `第一段示意注水 ${first} g`, time: null, target: first, amount: first },
        { text: `第二段示意注水 ${second} g`, time: null, target: first + second, amount: second },
        { text: `最後一段示意注水 ${totalWater - first - second} g`, time: null, target: totalWater, amount: totalWater - first - second }
      ]
    };
  }

  let cumulative = 0;
  const steps = [];
  for (const text of lines) {
    const directTargets = targetsInGrams(text);
    const segmentAmount = amountInGrams(text);
    const time = timestampSeconds(text);
    if (directTargets.length) {
      directTargets.forEach((directTarget, index) => {
        const target = Math.min(totalWater, Math.max(cumulative, directTarget));
        const amount = target - cumulative;
        if (amount <= 0) return;
        cumulative = target;
        steps.push({ text: directTargets.length > 1 ? `第 ${index + 1} 次注水｜${text}` : text, time, target, amount });
      });
      continue;
    }
    const target = Math.min(totalWater, cumulative + (segmentAmount ?? 0));
    const amount = target - cumulative;
    cumulative = target;
    steps.push({ text, time, target, amount });
  }
  if (cumulative < totalWater - .5) {
    const amount = Math.round((totalWater - cumulative) * 10) / 10;
    steps.push({ text: `補足至模板總水量 ${totalWater} g（示意）`, time: null, target: totalWater, amount });
  }
  return { estimated: false, steps };
}

function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return '依步驟操作';
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function renderBrewSimulation(recipe) {
  const { estimated, steps } = parseRecipeSteps(recipe);
  const stepMarkup = steps.map((step, index) => `<li data-sim-step="${index}"><span class="sim-step-number">${index + 1}</span><span class="sim-step-copy"><strong>${escapeHtml(step.text)}</strong><small>${escapeHtml(formatTime(step.time))}${step.amount > 0 ? `　·　注入 ${step.amount} g　·　累計 ${step.target} g` : ''}</small></span></li>`).join('');
  const ratio = Number(recipe.dose) > 0 ? (Number(recipe.water) / Number(recipe.dose)).toFixed(1) : '—';
  return `<div class="modal-head"><div><div class="eyebrow">BREW SIMULATOR</div><h2>手沖沖煮模擬</h2><p>${escapeHtml(recipe.name)}　·　${escapeHtml(recipe.dripper || '未指定濾杯')}</p></div><button class="close" onclick="closeModal()" aria-label="關閉模擬">×</button></div><section class="brew-simulator" id="brew-simulation"><div class="sim-params"><span>${Number(recipe.dose) || 0} g 粉</span><span>${Number(recipe.water) || 0} g 水</span><span>${recipe.temp || '—'} °C</span><span>1 : ${ratio}</span></div><p class="sim-caveat">${estimated ? '此模板沒有分段步驟，以下以三段比例示意注水，並非原始配方。' : '依模板文字逐段預演；動畫只表示步驟與水量，不會預測實際萃取或風味。時間標記供參考，演示速度不代表實際沖煮時間。'}</p><div class="sim-layout"><div class="sim-visual-column"><div class="sim-visual" data-sim-visual><svg class="sim-brew-svg" viewBox="0 0 320 300" role="img" aria-labelledby="sim-svg-title sim-svg-desc"><title id="sim-svg-title">咖啡注水與滴濾動畫</title><desc id="sim-svg-desc">水從手沖壺注入濾杯，咖啡液滴入下方分享壺。</desc><path class="sim-kettle" d="M27 36h62l14 20-15 13H42L27 56Z"/><path class="sim-kettle-spout" d="m91 43 39 9-10 14-33-3"/><path class="sim-pour-stream" data-sim-stream d="M126 67 148 103"/><path class="sim-dripper" d="M92 96h136l-31 97h-74Z"/><g clip-path="url(#sim-dripper-clip)"><path d="M92 96h136l-31 97h-74Z" fill="#f5f0e5"/><rect data-sim-water x="105" y="193" width="110" height="0" rx="3"/></g><defs><clipPath id="sim-dripper-clip"><path d="M92 96h136l-31 97h-74Z"/></clipPath></defs><path class="sim-coffee-bed" d="M127 181h66l-7 13h-52Z"/><ellipse class="sim-drop" data-sim-drop cx="160" cy="205" rx="4" ry="7"/><path class="sim-server" d="M91 225h138l-10 55H101Z"/><path class="sim-server-handle" d="M229 237h18q14 0 14 14t-14 14h-20"/><rect class="sim-server-coffee" data-sim-coffee x="103" y="273" width="114" height="0" rx="2"/><path class="sim-server-mark" d="M111 239h97"/><text class="sim-label" x="160" y="294" text-anchor="middle">分享壺</text></svg><div class="sim-stage-status" data-sim-status aria-live="polite">準備開始，依序預演每一段注水。</div></div><div class="sim-water-meter"><div><span>累計注水</span><strong data-sim-water-label>0 / ${Number(recipe.water) || 0} g</strong></div><div class="sim-meter-track" role="progressbar" aria-label="累計模擬注水量" aria-valuemin="0" aria-valuemax="${Number(recipe.water) || 0}" aria-valuenow="0"><span data-sim-meter></span></div></div><div class="sim-controls"><button class="btn btn-primary" type="button" data-sim-next>注入第一段</button><button class="btn btn-light" type="button" data-sim-auto>自動演示</button><button class="btn btn-quiet" type="button" data-sim-reset>重播</button></div></div><div class="sim-step-panel"><div class="sim-panel-heading"><div><div class="eyebrow">POUR SEQUENCE</div><h3>注水步驟</h3></div><span class="pill" data-sim-step-count>1 / ${steps.length}</span></div><ol class="sim-step-list">${stepMarkup}</ol></div></div></section>`;
}

export function mountBrewSimulation(root, recipe) {
  const { steps } = parseRecipeSteps(recipe);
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
  const coffeeRect = root.querySelector('[data-sim-coffee]');
  const listItems = [...root.querySelectorAll('[data-sim-step]')];
  let stepIndex = 0;
  let poured = 0;
  let collected = 0;
  let running = false;
  let animating = false;
  let intervalId = 0;
  let animationTimeout = 0;

  const updateMeters = () => {
    const percentage = Math.min(100, poured / totalWater * 100);
    waterLabel.textContent = `${Number(poured.toFixed(1))} / ${totalWater} g`;
    meter.style.width = `${percentage}%`;
    progressbar.setAttribute('aria-valuenow', String(Math.round(poured)));
    const serverHeight = collected > 0 ? Math.max(2, collected / totalWater * 34) : 0;
    coffeeRect.setAttribute('y', String(273 - serverHeight));
    coffeeRect.setAttribute('height', String(serverHeight));
  };
  const updateSteps = () => {
    listItems.forEach((item, index) => {
      item.classList.toggle('is-current', index === stepIndex && stepIndex < steps.length);
      item.classList.toggle('is-done', index < stepIndex);
      item.setAttribute('aria-current', index === stepIndex && stepIndex < steps.length ? 'step' : 'false');
    });
    if (stepIndex >= steps.length) {
      stepCount.textContent = `${steps.length} / ${steps.length} 完成`;
      nextButton.textContent = '模擬完成';
      nextButton.disabled = true;
      status.textContent = `預演完成，累計注水 ${Number(poured.toFixed(1))} g。`;
      stopAuto();
      return;
    }
    stepCount.textContent = `${stepIndex + 1} / ${steps.length}`;
    const step = steps[stepIndex];
    nextButton.textContent = step.amount > 0 ? `注入第 ${stepIndex + 1} 段（${Number(step.amount.toFixed(1))} g）` : `進行第 ${stepIndex + 1} 步`;
    status.textContent = `下一步：${step.text}`;
  };
  const stopAuto = () => {
    clearInterval(intervalId);
    intervalId = 0;
    running = false;
    autoButton.textContent = '自動演示';
  };
  const advance = () => {
    if (animating || stepIndex >= steps.length) return;
    const step = steps[stepIndex];
    const amount = Math.max(0, Math.min(step.amount, totalWater - poured));
    if (amount > 0) {
      poured += amount;
      collected += amount * .82;
      visual.classList.add('is-pouring');
      waterRect.setAttribute('y', '130');
      waterRect.setAttribute('height', String(Math.min(55, 12 + amount / totalWater * 55)));
      status.textContent = `注水中：${Number(amount.toFixed(1))} g`;
    } else {
      status.textContent = `停留或等待：${step.text}`;
    }
    updateMeters();
    animating = true;
    animationTimeout = window.setTimeout(() => {
      visual.classList.remove('is-pouring');
      if (amount > 0) visual.classList.add('is-dripping');
      waterRect.setAttribute('height', '4');
      waterRect.setAttribute('y', '188');
      animationTimeout = window.setTimeout(() => {
        visual.classList.remove('is-dripping');
        animating = false;
        stepIndex += 1;
        updateSteps();
      }, amount > 0 ? 800 : 250);
    }, amount > 0 ? 700 : 250);
  };
  const toggleAuto = () => {
    if (running) {
      stopAuto();
      status.textContent = '自動演示已暫停。';
      return;
    }
    if (stepIndex >= steps.length) return;
    running = true;
    autoButton.textContent = '暫停演示';
    advance();
    intervalId = window.setInterval(advance, 1900);
  };
  const reset = () => {
    stopAuto();
    clearTimeout(animationTimeout);
    visual.classList.remove('is-pouring', 'is-dripping');
    animating = false;
    stepIndex = 0;
    poured = 0;
    collected = 0;
    waterRect.setAttribute('height', '0');
    waterRect.setAttribute('y', '193');
    updateMeters();
    updateSteps();
  };
  nextButton.addEventListener('click', advance);
  autoButton.addEventListener('click', toggleAuto);
  resetButton.addEventListener('click', reset);
  updateMeters();
  updateSteps();
  return () => {
    stopAuto();
    clearTimeout(animationTimeout);
    nextButton.removeEventListener('click', advance);
    autoButton.removeEventListener('click', toggleAuto);
    resetButton.removeEventListener('click', reset);
  };
}
