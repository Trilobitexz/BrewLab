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
    return `<span class="grinder-dial-tick" data-dial-tick="${level}" style="transform:translate(-50%,-50%) rotate(${angle}deg) translateY(-99px) rotate(${-angle}deg)"></span>`;
  }).join('');
  return `<section class="grinder-dial-panel" aria-label="Bodum Bistro 10903 研磨位置參考"><div class="grinder-dial-heading"><div><strong>Bodum Bistro 10903</strong><p>以紅色機身和簡潔的中央刻度呈現。拖曳外圈或點選檔位可調整記錄值。</p></div><span class="grinder-dial-badge">12 段研磨參考</span></div><button class="grinder-dial" type="button" role="slider" tabindex="0" aria-label="Bodum Bistro 10903 研磨位置參考" aria-valuemin="1" aria-valuemax="12" aria-valuenow="6" aria-valuetext="個人記錄參考位置 6，共 12 格" data-grinder-dial><span class="grinder-machine-body" aria-hidden="true"><span class="grinder-dial-scale" data-dial-scale>${ticks}<span class="grinder-dial-needle" data-dial-needle></span><span class="grinder-dial-center"><strong data-dial-readout>6</strong><small>研磨參考 · 12 格</small></span></span></span></button><p class="grinder-dial-note">外觀以你的 Bodum Bistro 10903 為參考，省略豆槽和定時旋鈕。12 格只用來記錄個人研磨設定，不代表實機刻度或校準值。</p><div class="grinder-dial-sources"><a href="https://www.bodum.com/us/en/10903-01us-3-bistro" target="_blank" rel="noopener noreferrer">Bodum 產品資料</a><span aria-hidden="true">·</span><a href="https://d9pl0lig74xnv.cloudfront.net/product_manuals/0/5/05-10903_1.pdf" target="_blank" rel="noopener noreferrer">10903 系列說明書</a></div></section>`;
}

export function mountBodumGrinderDial(host, grinderInput, grindInput) {
  const dial = host?.querySelector('[data-grinder-dial]');
  if (!host || !dial || !grinderInput || !grindInput) return () => {};

  const scale = dial.querySelector('[data-dial-scale]');
  const readout = host.querySelector('[data-dial-readout]');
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
    dial.setAttribute('aria-valuetext', isCustom ? `自訂研磨設定：${grindInput.value}；方向鍵可調整 1 至 12 格的記錄參考` : `個人記錄參考位置 ${level}，共 12 格`);
    readout.textContent = isCustom ? '自訂' : String(level);
    needle.style.transform = `translate(-50%,-50%) rotate(${angle}deg) translateY(-99px)`;
    dial.querySelectorAll('[data-dial-tick]').forEach((tick) => {
      tick.classList.toggle('is-active', Number(tick.dataset.dialTick) === level && !isCustom);
    });
  };

  const updateVisibility = () => { host.hidden = !isBodumGrinder(grinderInput.value); };
  const selectFromPointer = (event) => {
    const bounds = (scale || dial).getBoundingClientRect();
    const x = event.clientX - (bounds.left + bounds.width / 2);
    const y = event.clientY - (bounds.top + bounds.height / 2);
    const radius = Math.hypot(x, y);
    if (radius < bounds.width * 0.29 || radius > bounds.width * 0.56) return false;
    const angle = (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2);
    level = (Math.round(angle / (Math.PI * 2) * 12) % 12) + 1;
    sync({ write: true });
    return true;
  };
  const onPointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (!selectFromPointer(event)) return;
    dragging = true;
    dial.setPointerCapture?.(event.pointerId);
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
