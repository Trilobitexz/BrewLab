import { formatFlavorTag } from './sensory-descriptor-picker.js';

const MAX_BACKUP_LENGTH = 10_000_000;
const MAX_RECORDS = 10_000;
const SCHEMAS = {
  beans: {
    required: { id: 'id', name: ['text', 120] },
    optional: {
      roaster: ['text', 120], origin: ['text', 160], process: ['text', 120], roastLevel: ['text', 30],
      roastDate: 'date-or-empty', flavorNotes: ['text', 500], note: ['text', 2000], archivedAt: 'date-or-null'
    }
  },
  recipes: {
    required: { id: 'id', name: ['text', 120], dose: ['number', 0, 100], water: ['number', 0, 5000], temp: ['number', 50, 100], dripper: ['text-nonempty', 80], time: ['integer', 1, 7200] },
    optional: {
      beanId: 'id-optional', grinder: ['text', 120], grind: ['text', 120], brewSteps: ['text', 2400],
      sourceTitle: ['text', 160], sourceUrl: 'https-url', relatedSourceTitle: ['text', 160],
      relatedSourceUrl: 'https-url', sourceNote: ['text', 2000]
    }
  },
  brews: {
    required: { id: 'id', beanName: ['text-nonempty', 120], date: 'date', dose: ['number', 0, 100], water: ['number', 0, 5000], temp: ['number', 50, 100], dripper: ['text-nonempty', 80], time: ['integer', 1, 7200], rating: ['integer', 1, 5] },
    optional: {
      beanId: 'id-optional', recipeId: 'id-optional', ratio: ['number', 0, 500], grinder: ['text', 120], grind: ['text', 120],
      acidity: ['integer', 1, 5], sweetness: ['integer', 1, 5], bitterness: ['integer', 1, 5], body: ['integer', 1, 5],
      tags: 'tags', note: ['text', 3000]
    }
  },
  experiments: {
    required: { id: 'id', name: ['text-nonempty', 120], variable: 'variable', baselineBrewId: 'id', brewIds: 'brew-ids', notes: ['text', 2000] },
    optional: {}
  }
};
const PREFERENCE_SCHEMA = {
  id: 'id',
  locale: 'locale', sensoryMode: 'sensory-mode', timezone: 'timezone', weightUnit: 'weight-unit', temperatureUnit: 'temperature-unit',
  dose: ['number', 0, 100], water: ['number', 0, 5000], temp: ['number', 50, 100], time: ['integer', 1, 7200],
  dripper: ['text', 80], grinder: ['text', 120], grind: ['text', 120]
};
const VARIABLE_VALUES = new Set(['temperature', 'ratio', 'time', 'grind', 'pour', 'other']);
const TIME_ZONES = new Set(['Asia/Taipei', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Singapore', 'Asia/Hong_Kong', 'Australia/Sydney', 'Europe/London', 'Europe/Paris', 'America/Los_Angeles', 'America/New_York', 'UTC']);

function isDate(value) {
  return typeof value === 'string' && value.length <= 64 && Number.isFinite(Date.parse(value));
}

function matchesType(value, rule) {
  if (rule === 'id') return (typeof value === 'string' || typeof value === 'number') && String(value).length > 0 && String(value).length <= 1500;
  if (rule === 'id-optional') return value === '' || matchesType(value, 'id');
  if (rule === 'date') return isDate(value);
  if (rule === 'date-or-null') return value === null || isDate(value);
  if (rule === 'date-or-empty') return value === '' || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && isDate(value));
  if (rule === 'https-url') return value === '' || (typeof value === 'string' && value.length <= 500 && /^https:\/\/[^\s]+$/i.test(value));
  if (rule === 'tags') return Array.isArray(value) && value.length <= 100 && value.every(tag => typeof tag === 'string' && tag.length <= 80);
  if (rule === 'brew-ids') return Array.isArray(value) && value.length >= 2 && value.length <= 20 && value.every(id => matchesType(id, 'id')) && new Set(value.map(String)).size === value.length;
  if (rule === 'variable') return VARIABLE_VALUES.has(value);
  if (rule === 'locale') return value === 'zh-TW';
  if (rule === 'sensory-mode') return value === 'simple' || value === 'advanced';
  if (rule === 'timezone') return TIME_ZONES.has(value);
  if (rule === 'weight-unit') return value === 'g' || value === 'oz';
  if (rule === 'temperature-unit') return value === 'C' || value === 'F';
  if (Array.isArray(rule)) {
    const [type, first, second] = rule;
    if (type === 'text' || type === 'text-nonempty') return typeof value === 'string' && value.length <= first && (type !== 'text-nonempty' || value.trim().length > 0);
    if (type === 'number') return typeof value === 'number' && Number.isFinite(value) && value > first && value <= second;
    if (type === 'integer') return Number.isInteger(value) && value >= first && value <= second;
  }
  return false;
}

function validateObject(record, schema, label) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error(`備份中的${label}必須是物件。`);
  const allowed = new Set([...Object.keys(schema.required), ...Object.keys(schema.optional)]);
  for (const key of Object.keys(record)) if (!allowed.has(key)) throw new Error(`備份中的${label}含有不支援的欄位。`);
  for (const [key, rule] of Object.entries(schema.required)) {
    if (!(key in record) || !matchesType(record[key], rule)) throw new Error(`備份中的${label}欄位「${key}」格式不正確。`);
  }
  for (const [key, rule] of Object.entries(schema.optional)) {
    if (key in record && !matchesType(record[key], rule)) throw new Error(`備份中的${label}欄位「${key}」格式不正確。`);
  }
}

function validateCollection(data, key) {
  const records = data[key];
  if (!Array.isArray(records) || records.length > MAX_RECORDS) throw new Error(`備份中的「${key}」資料格式不正確或筆數超過上限。`);
  if (!SCHEMAS[key]) return;
  records.forEach((record, index) => validateObject(record, SCHEMAS[key], `「${key}」第 ${index + 1} 筆資料`));
  if (key === 'experiments') {
    for (const [index, record] of records.entries()) {
      if (!record.brewIds.map(String).includes(String(record.baselineBrewId))) throw new Error(`備份中的「experiments」第 ${index + 1} 筆基準紀錄不在實驗清單內。`);
    }
  }
}

function validatePreferences(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('備份中的偏好設定格式不正確。');
  for (const key of Object.keys(value)) if (!(key in PREFERENCE_SCHEMA)) throw new Error('備份中的偏好設定含有不支援的欄位。');
  for (const [key, rule] of Object.entries(PREFERENCE_SCHEMA)) {
    if (key in value && !matchesType(value[key], rule)) throw new Error(`備份中的偏好欄位「${key}」格式不正確。`);
  }
}

export function buildBackup({ beans = [], recipes = [], brews = [], experiments = [], preferences = {} }, exportedAt = new Date().toISOString()) {
  return { app: 'BrewLab', schemaVersion: 2, exportedAt, data: { beans, recipes, brews, experiments, preferences } };
}

export function parseBackupText(text) {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_LENGTH) throw new Error('備份檔案大小超過 10 MB，無法安全讀取。');
  let backup;
  try { backup = JSON.parse(String(text)); }
  catch { throw new Error('檔案不是有效的 JSON。'); }
  if (!backup || backup.app !== 'BrewLab' || ![1, 2].includes(backup.schemaVersion) || !backup.data || typeof backup.data !== 'object' || Array.isArray(backup.data)) {
    throw new Error('這不是支援的 BrewLab 備份檔（目前支援 schema v1、v2）。');
  }
  const data = backup.data;
  const allowedKeys = new Set(['beans', 'recipes', 'brews', 'experiments', 'preferences']);
  for (const key of Object.keys(data)) if (!allowedKeys.has(key)) throw new Error('備份含有不支援的資料集合。');
  for (const key of ['beans', 'recipes', 'brews']) validateCollection(data, key);
  if (data.experiments !== undefined) validateCollection(data, 'experiments');
  if (data.preferences !== undefined) validatePreferences(data.preferences);
  if (backup.exportedAt !== undefined && (typeof backup.exportedAt !== 'string' || backup.exportedAt.length > 64)) throw new Error('備份時間格式不正確。');
  return { schemaVersion: backup.schemaVersion, exportedAt: typeof backup.exportedAt === 'string' ? backup.exportedAt : '', data: { beans: data.beans, recipes: data.recipes, brews: data.brews, experiments: data.experiments || [], preferences: data.preferences || null } };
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
  for (const brew of brews) rows.push(columns.map(([key]) => safeCsvCell(key === 'tags' ? (brew.tags || []).map(formatFlavorTag).join('、') : brew[key])));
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
