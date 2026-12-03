export const BODUM_GRINDER_NAME = 'Bodum Bistro 10903';
export const DEFAULT_BODUM_GRIND_LEVEL = 6;

const clampLevel = (value) => Math.min(12, Math.max(1, Math.round(Number(value) || DEFAULT_BODUM_GRIND_LEVEL)));

export function parseBodumGrindLevel(value) {
  const match = String(value ?? '').trim().match(/^(?:第\s*)?(\d{1,2})(?:\s*(?:\/\s*12|格))?$/);
  if (!match) return null;
  const level = Number(match[1]);
  return level >= 1 && level <= 12 ? level : null;
}

export function isBodumGrinder(value) {
  return /bodum\s+bistro(?:\s+10903)?/i.test(String(value ?? '').trim());
}

export function renderBodumGrinderDial() {
  const ticks = Array.from({ length: 12 }, (_, index) => {
    const level = index + 1;
    const angle = index * 30;
    return `<span class="grinder-dial-tick" data-dial-tick="${level}" style="--tick-angle:${angle}deg;transform:translate(-50%,-50%) rotate(${angle}deg) translateY(-86px) rotate(${-angle}deg)">${level}</span>`;
  }).join('');
  return `<section class="grinder-dial-panel" aria-label="Bodum Bistro 10903 研磨刻度"><div class="grinder-dial-heading"><div><strong>Bodum Bistro · 12 格研磨盤</strong><p>拖曳或點選刻度調整；6/12 為中位起始值，請依豆子與沖煮結果微調。</p></div><span class="grinder-dial-badge">不鏽鋼錐刀</span></div><button class="grinder-dial" type="button" role="slider" tabindex="0" aria-label="Bodum Bistro 10903 研磨刻度" aria-valuemin="1" aria-valuemax="12" aria-valuenow="6" aria-valuetext="第 6 格，共 12 格" data-grinder-dial><span class="grinder-dial-scale" aria-hidden="true">${ticks}</span><span class="grinder-dial-needle" data-dial-needle></span><span class="grinder-dial-hub" aria-hidden="true"><small>研磨刻度</small><strong data-dial-readout>6</strong><small>/ 12</small></span></button><p class="grinder-dial-note">刻度只記錄機身上的 1–12 段位置；不同豆子可用沖煮結果找到合適設定。</p></section>`;
}

export function mountBodumGrinderDial(host, grinderInput, grindInput) {
  const dial = host?.querySelector('[data-grinder-dial]');
  if (!host || !dial || !grinderInput || !grindInput) return () => {};

  const readout = dial.querySelector('[data-dial-readout]');
  const needle = dial.querySelector('[data-dial-needle]');
  let level = parseBodumGrindLevel(grindInput.value) ?? DEFAULT_BODUM_GRIND_LEVEL;
  let dragging = false;

  const sync = ({ write = false } = {}) => {
    if (write) {
      grindInput.value = `${level}/12`;
      grindInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const parsed = parseBodumGrindLevel(grindInput.value);
    if (parsed != null) level = parsed;
    const isCustom = Boolean(String(grindInput.value ?? '').trim()) && parsed == null;
    const angle = (level - 1) * 30;
    dial.dataset.level = String(level);
    dial.classList.toggle('is-custom', isCustom);
    dial.setAttribute('aria-valuenow', String(level));
    dial.setAttribute('aria-valuetext', isCustom ? `自訂研磨設定：${grindInput.value}；方向鍵可選擇 1 至 12 格` : `第 ${level} 格，共 12 格`);
    readout.textContent = isCustom ? '自訂' : String(level);
    needle.style.transform = `translateX(-50%) rotate(${angle}deg)`;
    dial.querySelectorAll('[data-dial-tick]').forEach((tick) => {
      tick.classList.toggle('is-active', Number(tick.dataset.dialTick) === level && !isCustom);
    });
  };

  const updateVisibility = () => { host.hidden = !isBodumGrinder(grinderInput.value); };
  const selectFromPointer = (event) => {
    const bounds = dial.getBoundingClientRect();
    const x = event.clientX - (bounds.left + bounds.width / 2);
    const y = event.clientY - (bounds.top + bounds.height / 2);
    const angle = (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2);
    level = (Math.round(angle / (Math.PI * 2) * 12) % 12) + 1;
    sync({ write: true });
  };
  const onPointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    dragging = true;
    dial.setPointerCapture?.(event.pointerId);
    selectFromPointer(event);
    event.preventDefault();
  };
  const onPointerMove = (event) => { if (dragging) selectFromPointer(event); };
  const onPointerEnd = () => { dragging = false; };
  const onKeyDown = (event) => {
    let next = level;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next += 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next -= 1;
    else if (event.key === 'Home') next = 1;
    else if (event.key === 'End') next = 12;
    else return;
    event.preventDefault();
    level = clampLevel(next);
    sync({ write: true });
  };
  const onModelInput = () => updateVisibility();
  const onSettingInput = () => sync();

  dial.addEventListener('pointerdown', onPointerDown);
  dial.addEventListener('pointermove', onPointerMove);
  dial.addEventListener('pointerup', onPointerEnd);
  dial.addEventListener('pointercancel', onPointerEnd);
  dial.addEventListener('keydown', onKeyDown);
  grinderInput.addEventListener('input', onModelInput);
  grindInput.addEventListener('input', onSettingInput);
  updateVisibility();
  sync();

  return () => {
    dial.removeEventListener('pointerdown', onPointerDown);
    dial.removeEventListener('pointermove', onPointerMove);
    dial.removeEventListener('pointerup', onPointerEnd);
    dial.removeEventListener('pointercancel', onPointerEnd);
    dial.removeEventListener('keydown', onKeyDown);
    grinderInput.removeEventListener('input', onModelInput);
    grindInput.removeEventListener('input', onSettingInput);
  };
}
