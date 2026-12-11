import { escapeHtml } from '../shared/format.js';
import { translateText } from './i18n.js';

const FLAVOR_GROUPS = [
  {
    id: 'fruit', label: '果香', groups: [
      { id: 'citrus', label: '柑橘', terms: [['lemon', '檸檬'], ['orange', '橙子'], ['bergamot', '佛手柑']] },
      { id: 'berry', label: '莓果', terms: [['strawberry', '草莓'], ['blueberry', '藍莓'], ['blackcurrant', '黑醋栗']] },
      { id: 'stone-fruit', label: '核果', terms: [['peach', '桃子'], ['apricot', '杏桃'], ['plum', '李子']] },
      { id: 'other-fruit', label: '其他水果', terms: [['apple', '蘋果'], ['grape', '葡萄'], ['tropical-fruit', '熱帶水果']] }
    ]
  },
  {
    id: 'floral', label: '花香與茶感', groups: [
      { id: 'floral-notes', label: '花香', terms: [['jasmine', '茉莉'], ['rose', '玫瑰'], ['orange-blossom', '橙花']] },
      { id: 'tea-notes', label: '茶感', terms: [['black-tea', '紅茶'], ['green-tea', '綠茶'], ['oolong-tea', '烏龍茶']] }
    ]
  },
  {
    id: 'sweet', label: '甜香', groups: [
      { id: 'sugars', label: '糖與糖漿', terms: [['honey', '蜂蜜'], ['caramel', '焦糖'], ['brown-sugar', '黑糖']] },
      { id: 'sweet-aroma', label: '甜香氣息', terms: [['vanilla', '香草'], ['maple', '楓糖'], ['molasses', '糖蜜']] }
    ]
  },
  {
    id: 'nut-cocoa', label: '堅果與可可', groups: [
      { id: 'nuts', label: '堅果', terms: [['almond', '杏仁'], ['hazelnut', '榛果'], ['walnut', '核桃']] },
      { id: 'cocoa', label: '可可', terms: [['cocoa', '可可'], ['milk-chocolate', '牛奶巧克力'], ['dark-chocolate', '黑巧克力']] }
    ]
  },
  {
    id: 'herbal-spice', label: '香料與草本', groups: [
      { id: 'spices', label: '香料', terms: [['cinnamon', '肉桂'], ['clove', '丁香'], ['pepper', '胡椒']] },
      { id: 'herbs', label: '草本', terms: [['mint', '薄荷'], ['herbal', '草本'], ['lemongrass', '檸檬草']] }
    ]
  },
  {
    id: 'roasted-fermented', label: '烘焙與發酵', groups: [
      { id: 'roasted', label: '烘焙氣息', terms: [['toast', '烤吐司'], ['smoke', '煙燻'], ['wood', '木質']] },
      { id: 'fermented', label: '發酵與酒香', terms: [['wine', '酒香'], ['fermented', '發酵感'], ['yogurt', '優格']] }
    ]
  }
];

const DESCRIPTORS = FLAVOR_GROUPS.flatMap((category) => category.groups.flatMap((group) => group.terms.map(([id, label]) => {
  const value = `sensory:${category.id}/${group.id}/${id}`;
  return [value, { value, label, path: `${category.label} › ${group.label} › ${label}` }];
}))).reduce((map, [value, descriptor]) => map.set(value, descriptor), new Map());

export function isSensoryDescriptor(value) {
  return DESCRIPTORS.has(String(value ?? ''));
}

export function formatFlavorTag(value) {
  const descriptor = DESCRIPTORS.get(String(value ?? ''));
  return descriptor ? translateText(descriptor.label) : String(value ?? '');
}

export function flavorTagPath(value) {
  const descriptor = DESCRIPTORS.get(String(value ?? ''));
  return descriptor ? descriptor.path.split(' › ').map(translateText).join(' › ') : String(value ?? '');
}

export function customFlavorTags(tags = []) {
  return (Array.isArray(tags) ? tags : []).filter((tag) => !isSensoryDescriptor(tag));
}

export function collectFlavorTags({ customText = '', descriptors = [] } = {}) {
  const freeTags = String(customText).split(/[，,]/).map((tag) => tag.trim()).filter(Boolean);
  return [...new Set([...(Array.isArray(descriptors) ? descriptors : []), ...freeTags])];
}

export function renderSensoryDescriptorPicker(selectedTags = []) {
  const selected = new Set((Array.isArray(selectedTags) ? selectedTags : []).filter(isSensoryDescriptor));
  const categories = FLAVOR_GROUPS.map((category) => {
    const groups = category.groups.map((group) => `<fieldset class="sensory-descriptor-group"><legend>${escapeHtml(group.label)}</legend><div class="sensory-descriptor-options">${group.terms.map(([id, label]) => {
      const value = `sensory:${category.id}/${group.id}/${id}`;
      return `<label class="sensory-descriptor-option"><input type="checkbox" name="sensoryDescriptors" value="${value}" ${selected.has(value) ? 'checked' : ''}><span>${escapeHtml(label)}</span></label>`;
    }).join('')}</div></fieldset>`).join('');
    return `<details class="sensory-descriptor-category"><summary>${escapeHtml(category.label)}</summary>${groups}</details>`;
  }).join('');

  return `<details class="sensory-descriptor-picker"><summary>開啟階層式風味描述選擇器</summary><p class="field-hint">依「風味類別 → 子類 → 描述詞」多選；這是 BrewLab 的自訂整理，供個人記錄，不是 SCA 官方評分表。</p><div class="sensory-descriptor-categories">${categories}</div></details>`;
}

export function renderSavedSensoryDescriptors(tags = []) {
  const descriptors = (Array.isArray(tags) ? tags : []).filter(isSensoryDescriptor);
  if (!descriptors.length) return '';
  return `<div class="saved-sensory-descriptors"><span>已記錄的分類描述（切換至進階模式可修改）</span><div class="sensory-descriptor-options">${descriptors.map((value) => `<span class="sensory-descriptor-option" title="${escapeHtml(flavorTagPath(value))}">${escapeHtml(formatFlavorTag(value))}</span><input type="hidden" name="sensoryDescriptors" value="${escapeHtml(value)}">`).join('')}</div></div>`;
}

export function summarizeFlavorDescriptors(brews = []) {
  const summaries = new Map();
  for (const brew of Array.isArray(brews) ? brews : []) {
    const uniqueTags = new Set((Array.isArray(brew?.tags) ? brew.tags : []).map((tag) => String(tag ?? '').trim()).filter(Boolean));
    for (const tag of uniqueTags) {
      const item = summaries.get(tag) ?? { tag, label: formatFlavorTag(tag), path: flavorTagPath(tag), count: 0, preferenceTotal: 0, preferenceCount: 0 };
      item.count += 1;
      const rating = Number(brew.rating);
      if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
        item.preferenceTotal += rating;
        item.preferenceCount += 1;
      }
      summaries.set(tag, item);
    }
  }
  return [...summaries.values()]
    .map(({ preferenceTotal, preferenceCount, ...item }) => ({
      ...item,
      preferenceCount,
      averagePreference: preferenceCount ? preferenceTotal / preferenceCount : null
    }))
    .sort((first, second) => second.count - first.count || first.label.localeCompare(second.label, 'zh-TW'));
}
