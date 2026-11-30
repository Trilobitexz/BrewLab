export function buildBackup({ beans = [], recipes = [], brews = [], preferences = {} }, exportedAt = new Date().toISOString()) {
  return { app: 'BrewLab', schemaVersion: 1, exportedAt, data: { beans, recipes, brews, preferences } };
}

function safeCsvCell(value) {
  let text = value === undefined || value === null ? '' : String(value);
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function buildBrewsCsv(brews = []) {
  const columns = [
    ['date', '沖煮日期'], ['beanName', '咖啡豆'], ['dripper', '濾杯'], ['dose', '粉量(g)'], ['water', '水量(g)'],
    ['temp', '水溫(°C)'], ['time', '沖煮秒數'], ['rating', '喜好評分'], ['acidity', '酸度'], ['sweetness', '甜度'],
    ['bitterness', '苦度'], ['body', '醇厚度'], ['grinder', '磨豆機'], ['grind', '研磨設定'], ['tags', '風味標籤'], ['note', '品飲筆記']
  ];
  const rows = [columns.map(([, label]) => safeCsvCell(label))];
  for (const brew of brews) rows.push(columns.map(([key]) => safeCsvCell(key === 'tags' ? (brew.tags || []).join('、') : brew[key])));
  return `\uFEFF${rows.map(row => row.join(',')).join('\r\n')}`;
}

export function downloadExport(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportJsonBackup(data) {
  const backup = buildBackup(data);
  downloadExport(`brewlab-backup-${new Date().toISOString().slice(0, 10)}.json`, `${JSON.stringify(backup, null, 2)}\n`, 'application/json;charset=utf-8');
}

export function exportBrewsCsv(brews) {
  downloadExport(`brewlab-brews-${new Date().toISOString().slice(0, 10)}.csv`, buildBrewsCsv(brews), 'text/csv;charset=utf-8');
}
