import assert from 'node:assert/strict';
import test from 'node:test';
import { filterBrewHistory } from '../src/features/brew-history-controller.js';

const now = Date.parse('2026-12-05T12:00:00.000Z');
const brews = [
  { id: 'older', beanName: '衣索比亞 花香', dripper: 'V60', tags: ['柑橘'], note: '清爽', date: '2026-10-01T00:00:00.000Z' },
  { id: 'newer', beanName: '哥倫比亞 可可', dripper: 'Kalita', tags: ['巧克力'], note: '甜感', date: '2026-12-01T00:00:00.000Z' },
  { id: 'latest', beanName: '衣索比亞 水洗', dripper: 'V60', tags: ['白花'], note: '', date: '2026-12-04T00:00:00.000Z' }
];

test('brew history filters by case-insensitive bean, note, and flavor text, newest first', () => {
  assert.deepEqual(filterBrewHistory(brews, { query: '衣索比亞', now }).map((brew) => brew.id), ['latest', 'older']);
  assert.deepEqual(filterBrewHistory(brews, { query: '巧克力', now }).map((brew) => brew.id), ['newer']);
  assert.deepEqual(filterBrewHistory(brews, { query: '清爽', now }).map((brew) => brew.id), ['older']);
});

test('brew history filters by dripper and selected time window', () => {
  assert.deepEqual(filterBrewHistory(brews, { dripper: 'V60', now }).map((brew) => brew.id), ['latest', 'older']);
  assert.deepEqual(filterBrewHistory(brews, { period: '30', now }).map((brew) => brew.id), ['latest', 'newer']);
});
