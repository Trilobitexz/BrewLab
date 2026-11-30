import test from 'node:test';
import assert from 'node:assert/strict';
import { compareBrews } from '../src/features/brew-comparison.js';
import { buildBackup, buildBrewsCsv } from '../src/features/data-export.js';

test('brew comparison highlights parameter, rating, and flavor differences', () => {
  const rows = compareBrews({ beanName: 'A', dose: 15, water: 240, temp: 92, time: 150, rating: 4, tags: ['莓果'] }, { beanName: 'A', dose: 15, water: 250, temp: 90, time: 165, rating: 5, tags: ['柑橘'] });
  assert.equal(rows.find(row => row.key === 'dose').different, false);
  assert.equal(rows.find(row => row.key === 'water').different, true);
  assert.equal(rows.find(row => row.key === 'time').left, '2:30');
  assert.equal(rows.find(row => row.key === 'tags').right, '柑橘');
});

test('JSON backup packages BrewLab data without adding account identifiers', () => {
  const data = { beans: [{ id: 'bean1' }], recipes: [], brews: [{ id: 'brew1' }], preferences: { timezone: 'Asia/Taipei' } };
  const backup = buildBackup(data, '2026-11-30T00:00:00.000Z');
  assert.deepEqual(backup.data, data);
  assert.equal(backup.app, 'BrewLab');
  assert.equal(backup.exportedAt, '2026-11-30T00:00:00.000Z');
  assert.equal('uid' in backup, false);
});

test('CSV export quotes values and neutralizes spreadsheet formulas', () => {
  const csv = buildBrewsCsv([{ beanName: '=IMPORTXML("x")', note: '很甜, 帶有 "莓果"', tags: ['莓果', '花香'] }]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv, /"'=IMPORTXML\(""x""\)"/);
  assert.match(csv, /"很甜, 帶有 ""莓果"""/);
  assert.match(csv, /"莓果、花香"/);
});
