import { EN_MESSAGES } from '../data/locales/en-US.js';
import { getLocale, normalizeLocale, setActiveLocale } from '../shared/locale.js';

let documentObserver = null;
const textState = new WeakMap();
const attributeState = new WeakMap();

export { getLocale, normalizeLocale };

export function translateText(source, locale = getLocale()) {
  if (normalizeLocale(locale) !== 'en-US') return source;
  const normalized = source.trim();
  if (!normalized) return source;
  const start = source.indexOf(normalized);
  const preserveWhitespace = (translation) => `${source.slice(0, start)}${translation}${source.slice(start + normalized.length)}`;
  const exact = EN_MESSAGES[source] ?? EN_MESSAGES[normalized];
  if (exact != null) return preserveWhitespace(exact);
  for (const [pattern, translate] of DYNAMIC_PATTERNS) {
    const match = normalized.match(pattern);
    if (match) return preserveWhitespace(translate(match));
  }
  return source;
}

const DYNAMIC_PATTERNS = [
  [/^穩定版 · v(\d+\.\d+\.\d+)$/, match => `Stable release · v${match[1]}`],
  [/^最新更新 · v?(\d+\.\d+\.\d+)$/, match => `Latest update · v${match[1]}`],
  [/^本次・(.+)$/, match => `Current · ${match[1]}`],
  [/^前次・(.+)$/, match => `Previous · ${match[1]}`],
  [/^(\d+(?:\.\d+)?) 分$/, match => match[1] + ' min'],
  [/^(\d+(?:\.\d+)?) 秒$/, match => `${match[1]} sec`],
  [/^同步衝突：(.+)$/, match => `Sync conflict: ${match[1]}`],
  [/^刪除實驗 (.+)$/, match => `Delete experiment ${match[1]}`],
  [/^編輯模板 (.+)$/, match => `Edit recipe ${match[1]}`],
  [/^編輯 (.+)$/, match => `Edit ${match[1]}`],
  [/^選擇 (.+) 進行雙杯對比$/, match => `Select ${match[1]} for a two-brew comparison`],
  [/^查看 (.+) 沖煮詳情$/, match => `View brew details for ${match[1]}`],
  [/^感官強度雷達圖：(.*)$/, match => `Sensory intensity radar chart: ${match[1]}`],
  [/^(\d+) 次沖煮$/, match => match[1] + ' brews'],
  [/^(.+)（(\d+)）$/, match => `${translateText(match[1])} (${match[2]})`],
  [/^(\d+) \/ 2 已選$/, match => `${match[1]} / 2 selected`],
  [/^注入第 (\d+) 段（([\d.]+) g）$/, match => `Pour ${match[1]} (${match[2]} g)`],
  [/^進行第 (\d+) 步$/, match => `Continue to step ${match[1]}`],
  [/^(\d+) \/ (\d+) 完成$/, match => `${match[1]} / ${match[2]} complete`],
  [/^下一段提醒 (.+) 後$/, match => `Next step in ${match[1]}`],
  [/^距下一段 (.+)$/, match => `${match[1]} until the next pour`],
  [/^預計完成 (.+) 後$/, match => `Estimated finish in ${match[1]}`],
  [/^已把 (.+) 填入沖煮紀錄草稿。$/, match => `Added ${match[1]} to the brew draft.`],
  [/^模板目標 (.+)，實際(相同|較長 .+|較短 .+)。$/, match => {
    const actual = match[2] === '相同' ? 'matches the target' : match[2].replace(/^較長 /, 'longer by ').replace(/^較短 /, 'shorter by ');
    return `Recipe target ${match[1]}; actual time ${actual}.`;
  }],
  [/^(\d+) 筆紀錄已選$/, match => `${match[1]} records selected`],
  [/^比較已選紀錄，(\d+) \/ 2 筆$/, match => `Compare selected brews, ${match[1]} / 2`],
  [/^第 (\d+) 步$/, match => `Step ${match[1]}`],
  [/^目前豆款，(\d+) 款，前往咖啡豆$/, match => `Active beans: ${match[1]}. Go to Beans`],
  [/^沖煮模板，(\d+) 組，前往模板$/, match => `Brew recipes: ${match[1]}. Go to Recipes`],
  [/^第 (\d+) 圈 · (\d+) 秒$/, match => `Lap ${match[1]} · ${match[2]} sec`],
  [/^樣本 n=(\d+)$/, match => `Sample n=${match[1]}`],
  [/^累計 (\d+(?:\.\d+)?) g$/, match => `Total ${match[1]} g`],
  [/^約\s*(.+)$/, match => `About ${translateText(match[1])}`],
  [/^(.+) 約$/, match => `${translateText(match[1])} (estimated)`],
  [/^(.+)的感官趨勢$/, match => `${match[1]} sensory trends`],
  [/^(.+) × 個人喜好$/, match => `${translateText(match[1])} × Personal preference`],
  [/^(\d+) 杯$/, match => match[1] + ' brews'],
  [/^(\d+) 筆紀錄$/, match => match[1] + ' records'],
  [/^(\d+) 款豆子$/, match => match[1] + ' beans'],
  [/^(\d+) 項不同$/, match => match[1] + ' differences'],
  [/^(\d+) 款$/, match => match[1] + ' beans'],
  [/^查看已封存（(\d+)）$/, match => `View archived (${match[1]})`],
  [/^查看使用中豆款（(\d+)）$/, match => `View active beans (${match[1]})`],
  [/^賞味期・第\s*(\d+)\s*天$/, match => `Freshness window · day ${match[1]}`],
  [/^建議優先品飲・第\s*(\d+)\s*天$/, match => `Enjoy soon · day ${match[1]}`],
  [/^烘焙日期\s+(.+)$/, match => `Roast date ${translateText(match[1])}`],
  [/^(.+?)\s粉　(.+?)\s水　(.+)$/, match => `${match[1]} coffee grounds　${match[2]} water　${match[3]}`],
  [/^目前外觀：跟隨裝置（(深色|淺色)）$/, match => `Appearance: Follow device (${match[1] === '深色' ? 'dark' : 'light'})`],
  [/^目前外觀：(.+)$/, match => `Appearance: ${translateText(match[1])}`],
  [/^已記錄的(.+)值$/, match => 'Recorded ' + translateText(match[1]) + ' value'],
  [/^(.+)分鐘$/, match => translateText(match[1]) + ' minutes'],
  [/^(.+)秒$/, match => translateText(match[1]) + ' seconds'],
  [/^研究、官方資料與實務建議會分開標示；整理與查閱日期：(.+)。$/, match => 'Research, official sources, and practical advice are labeled separately. Last reviewed: ' + match[1] + '.'],
  [/^(\d+) \/ 6 完成$/, match => match[1] + ' / 6 complete']
];

function isTranslatableText(node) {
  const parent = node.parentElement;
  if (!parent || parent.closest('script, style, code, textarea, [contenteditable="true"], [data-user-content]')) return false;
  return true;
}

function translateNode(node) {
  if (!isTranslatableText(node)) return;
  let state = textState.get(node);
  if (!state) {
    state = { source: node.nodeValue, output: null };
    textState.set(node, state);
  } else if (node.nodeValue !== state.output) {
    state.source = node.nodeValue;
  }
  const output = translateText(state.source);
  state.output = output;
  if (node.nodeValue !== output) node.nodeValue = output;
}

const LOCALIZED_ATTRIBUTES = ['aria-label', 'placeholder', 'title', 'alt'];

function translateAttributes(element) {
  if (element.closest?.('[data-user-content]')) return;
  let state = attributeState.get(element);
  if (!state) {
    state = Object.create(null);
    attributeState.set(element, state);
  }
  for (const name of LOCALIZED_ATTRIBUTES) {
    if (!element.hasAttribute?.(name)) continue;
    let attribute = state[name];
    const current = element.getAttribute(name);
    if (!attribute) attribute = state[name] = { source: current, output: null };
    else if (current !== attribute.output) attribute.source = current;
    const output = translateText(attribute.source);
    attribute.output = output;
    if (current !== output) element.setAttribute(name, output);
  }
}

export function localizeDocument(root = globalThis.document) {
  if (!root) return;
  const doc = root.nodeType === 9 ? root : root.ownerDocument;
  if (doc?.documentElement) doc.documentElement.lang = getLocale() === 'en-US' ? 'en' : 'zh-Hant';
  const walker = (root.ownerDocument ?? root).createTreeWalker(root, 4);
  let node = walker.nextNode();
  while (node) {
    translateNode(node);
    node = walker.nextNode();
  }
  if (root.querySelectorAll) {
    translateAttributes(root.nodeType === 1 ? root : doc.documentElement);
    root.querySelectorAll('*').forEach(translateAttributes);
  }
}

export function setLocale(value, root = globalThis.document) {
  setActiveLocale(value);
  localizeDocument(root);
  return getLocale();
}

export function observeLocaleChanges(root = globalThis.document) {
  if (!root || typeof MutationObserver === 'undefined') return () => {};
  documentObserver?.disconnect();
  documentObserver = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') translateNode(record.target);
      if (record.type === 'attributes') translateAttributes(record.target);
      for (const added of record.addedNodes ?? []) {
        if (added.nodeType === 3) translateNode(added);
        else if (added.nodeType === 1) localizeDocument(added);
      }
    }
  });
  documentObserver.observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: LOCALIZED_ATTRIBUTES
  });
  return () => {
    documentObserver?.disconnect();
    documentObserver = null;
  };
}
