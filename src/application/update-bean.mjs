const beanTextFields = Object.freeze({
  name: 120,
  roaster: 120,
  origin: 160,
  process: 120,
  roastLevel: 40,
  roastDate: 10,
  flavorNotes: 500,
  note: 2000
});

/**
 * Apply a bean edit to the bean collection.
 * Brew records are intentionally outside this use case: their beanName is a
 * snapshot of the name used at the time of brewing.
 */
export function updateBean({ beans, beanId, changes }) {
  if (!Array.isArray(beans)) throw new TypeError('豆款資料格式不正確。');
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
    throw new TypeError('豆款修改內容格式不正確。');
  }

  const current = beans.find(bean => String(bean.id) === String(beanId));
  if (!current || current.archivedAt) throw new Error('找不到可編輯的使用中豆款。');

  const updatedBean = { ...current };
  for (const [field, maxLength] of Object.entries(beanTextFields)) {
    if (!(field in changes)) continue;
    const value = String(changes[field] ?? '').trim();
    if (field === 'name' && !value) throw new Error('咖啡豆名稱不能空白。');
    if (value.length > maxLength) throw new Error(`${field === 'name' ? '咖啡豆名稱' : '豆款資料'}超過可輸入長度。`);
    updatedBean[field] = value;
  }

  if (!('name' in changes)) throw new Error('咖啡豆名稱為必填欄位。');

  return Object.freeze({
    beans: beans.map(bean => bean === current ? updatedBean : bean),
    bean: updatedBean,
    renamed: current.name !== updatedBean.name,
    previousName: current.name
  });
}
