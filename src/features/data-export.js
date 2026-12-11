import { formatFlavorTag } from './sensory-descriptor-picker.js';
import { DATA_CONTRACT, EXPERIMENT_VARIABLE_KEYS } from '../domain/data-contract.mjs';
import { isValidDateOnly } from '../shared/date-time.js';
import { SUPPORTED_LOCALES } from '../shared/locale.js';

const MAX_BACKUP_LENGTH = 10_000_000;
const MAX_RECORDS = 10_000;
const SCHEMAS = {
  beans: {
    required: { id: 'id', name: ['text', DATA_CONTRACT.bean.name] },
    optional: {
      roaster: ['text', DATA_CONTRACT.bean.roaster], origin: ['text', DATA_CONTRACT.bean.origin], process: ['text', DATA_CONTRACT.bean.process], roastLevel: ['text', DATA_CONTRACT.bean.roastLevel],
      roastDate: 'date-or-empty', flavorNotes: ['text', DATA_CONTRACT.bean.flavorNotes], note: ['text', DATA_CONTRACT.bean.note], archivedAt: 'date-or-null'
    }
  },
  recipes: {
    required: { id: 'id', name: ['text', DATA_CONTRACT.recipe.name], dose: ['number', DATA_CONTRACT.recipe.doseMinExclusive, DATA_CONTRACT.recipe.doseMax], water: ['number', DATA_CONTRACT.recipe.waterMinExclusive, DATA_CONTRACT.recipe.waterMax], temp: ['number', DATA_CONTRACT.recipe.temperatureMin, DATA_CONTRACT.recipe.temperatureMax], dripper: ['text-nonempty', DATA_CONTRACT.recipe.dripper], time: ['integer', DATA_CONTRACT.recipe.timeMin, DATA_CONTRACT.recipe.timeMax] },
    optional: {
      beanId: 'id-optional', grinder: ['text', DATA_CONTRACT.recipe.grinder], grind: ['text', DATA_CONTRACT.recipe.grind], brewSteps: ['text', DATA_CONTRACT.recipe.brewSteps],
      sourceTitle: ['text', DATA_CONTRACT.recipe.sourceTitle], sourceUrl: 'https-url', relatedSourceTitle: ['text', DATA_CONTRACT.recipe.relatedSourceTitle],
      relatedSourceUrl: 'https-url', sourceNote: ['text', DATA_CONTRACT.recipe.sourceNote]
    }
  },
  brews: {
    required: { id: 'id', beanName: ['text-nonempty', DATA_CONTRACT.brew.name], date: 'date', dose: ['number', DATA_CONTRACT.brew.doseMinExclusive, DATA_CONTRACT.brew.doseMax], water: ['number', DATA_CONTRACT.brew.waterMinExclusive, DATA_CONTRACT.brew.waterMax], temp: ['number', DATA_CONTRACT.brew.temperatureMin, DATA_CONTRACT.brew.temperatureMax], dripper: ['text-nonempty', DATA_CONTRACT.recipe.dripper], time: ['integer', DATA_CONTRACT.brew.timeMin, DATA_CONTRACT.brew.timeMax], rating: ['integer', DATA_CONTRACT.brew.ratingMin, DATA_CONTRACT.brew.ratingMax] },
    optional: {
      beanId: 'id-optional', recipeId: 'id-optional', ratio: ['number', DATA_CONTRACT.brew.ratioMinExclusive, DATA_CONTRACT.brew.ratioMax], grinder: ['text', DATA_CONTRACT.recipe.grinder], grind: ['text', DATA_CONTRACT.recipe.grind],
      acidity: ['integer', DATA_CONTRACT.brew.ratingMin, DATA_CONTRACT.brew.ratingMax], sweetness: ['integer', DATA_CONTRACT.brew.ratingMin, DATA_CONTRACT.brew.ratingMax], bitterness: ['integer', DATA_CONTRACT.brew.ratingMin, DATA_CONTRACT.brew.ratingMax], body: ['integer', DATA_CONTRACT.brew.ratingMin, DATA_CONTRACT.brew.ratingMax],
      tags: 'tags', note: ['text', DATA_CONTRACT.brew.notes]
    }
  },
  experiments: {
    required: { id: 'id', name: ['text-nonempty', DATA_CONTRACT.experiment.name], variable: 'variable', baselineBrewId: 'id', brewIds: 'brew-ids', notes: ['text', DATA_CONTRACT.experiment.notes] },
    optional: {}
  }
};
const PREFERENCE_SCHEMA = {
  id: 'id',
  locale: 'locale', sensoryMode: 'sensory-mode', timezone: 'timezone', weightUnit: 'weight-unit', temperatureUnit: 'temperature-unit',
  dose: ['number', 0, 100], water: ['number', 0, 5000], temp: ['number', 50, 100], time: ['integer', 1, 7200],
  dripper: ['text', 80], grinder: ['text', 120], grind: ['text', 120]
};
const VARIABLE_VALUES = new Set(EXPERIMENT_VARIABLE_KEYS);
const TIME_ZONES = new Set(['Asia/Taipei', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Singapore', 'Asia/Hong_Kong', 'Australia/Sydney', 'Europe/London', 'Europe/Paris', 'America/Los_Angeles', 'America/New_York', 'UTC']);

function isDate(value) {
  return typeof value === 'string' && value.length <= 64 && Number.isFinite(Date.parse(value));
}

function matchesType(value, rule) {
  if (rule === 'id') return (typeof value === 'string' || typeof value === 'number') && String(value).length > 0 && String(value).length <= 1500;
  if (rule === 'id-optional') return value === '' || matchesType(value, 'id');
  if (rule === 'date') return isDate(value);
  if (rule === 'date-or-null') return value === null || isDate(value);
  if (rule === 'date-or-empty') return value === '' || isValidDateOnly(value);
  if (rule === 'https-url') return value === '' || (typeof value === 'string' && value.length <= 500 && /^https:\/\/[^\s]+$/i.test(value));
  if (rule === 'tags') return Array.isArray(value) && value.length <= DATA_CONTRACT.flavorTags.maxRestorable && value.every(tag => typeof tag === 'string' && [...tag].length <= DATA_CONTRACT.flavorTags.maxLength);
  if (rule === 'brew-ids') return Array.isArray(value) && value.length >= DATA_CONTRACT.experiment.minBrews && value.length <= DATA_CONTRACT.experiment.maxBrews && value.every(id => matchesType(id, 'id')) && new Set(value.map(String)).size === value.length;
  if (rule === 'variable') return VARIABLE_VALUES.has(value);
  if (rule === 'locale') return SUPPORTED_LOCALES.includes(value);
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
