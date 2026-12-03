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
  return `<section class="grinder-dial-panel" aria-label="Bodum Bistro 10903 研磨位置參考"><div class="grinder-dial-heading"><div><strong>Bodum Bistro 10903 · 研磨位置參考</strong><p>拖曳或點選調整；6/12 是你的個人起始值，請依豆子與沖煮結果微調。</p></div><span class="grinder-dial-badge">不鏽鋼錐刀</span></div><button class="grinder-dial" type="button" role="slider" tabindex="0" aria-label="Bodum Bistro 10903 研磨位置參考" aria-valuemin="1" aria-valuemax="12" aria-valuenow="6" aria-valuetext="參考位置 6，共 12 格" data-grinder-dial><span class="grinder-dial-scale" aria-hidden="true">${ticks}</span><span class="grinder-dial-needle" data-dial-needle></span><span class="grinder-dial-hub" aria-hidden="true"><small>參考位置</small><strong data-dial-readout>6</strong><small>/ 12 格</small></span></button><p class="grinder-dial-note">Bodum 官方資料列出 12 段調節，說明書以粗／中／細描述研磨範圍。此轉盤數字是 BrewLab 的個人記錄參考，不代表原機上的數字刻度或精確校準位置。</p><div class="grinder-dial-sources"><a href="https://www.bodum.com/us/en/10903-01us-3-bistro" target="_blank" rel="noopener noreferrer">Bodum 產品資料</a><span aria-hidden="true">·</span><a href="https://d9pl0lig74xnv.cloudfront.net/product_manuals/0/5/05-10903_1.pdf" target="_blank" rel="noopener noreferrer">10903 系列說明書</a></div></section>`;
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
    dial.setAttribute('aria-valuetext', isCustom ? `自訂研磨設定：${grindInput.value}；方向鍵可調整 1 至 12 格的記錄參考` : `參考位置 ${level}，共 12 格`);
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
