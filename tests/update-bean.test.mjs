import assert from 'node:assert/strict';
import test from 'node:test';
import { updateBean } from '../src/application/update-bean.mjs';

const beans = [
  { id: 'bean-1', name: '衣索比亞・原名', origin: '谷吉', roastDate: '2026-11-12' },
  { id: 'bean-2', name: '另一款豆子' }
];

test('bean rename updates the bean record and keeps stable identity and existing metadata', () => {
  const result = updateBean({
    beans,
    beanId: 'bean-1',
    changes: { name: '  衣索比亞・新名稱  ', origin: '烏拉嘎' }
  });

  assert.equal(result.renamed, true);
  assert.equal(result.previousName, '衣索比亞・原名');
  assert.deepEqual(result.bean, {
    id: 'bean-1',
    name: '衣索比亞・新名稱',
    origin: '烏拉嘎',
    roastDate: '2026-11-12'
  });
  assert.equal(result.beans[0], result.bean);
  assert.equal(result.beans[1], beans[1]);
  assert.equal(beans[0].name, '衣索比亞・原名');
});

test('bean updates report when the name is unchanged', () => {
  const result = updateBean({ beans, beanId: 'bean-1', changes: { name: '衣索比亞・原名' } });
  assert.equal(result.renamed, false);
});

test('bean updates reject blank names, unknown beans, and archived beans', () => {
  assert.throws(() => updateBean({ beans, beanId: 'bean-1', changes: { name: '  ' } }), /不能空白/);
  assert.throws(() => updateBean({ beans, beanId: 'missing', changes: { name: '新名稱' } }), /找不到/);
  assert.throws(() => updateBean({ beans: [{ id: 'old', name: '封存豆', archivedAt: '2026-01-01' }], beanId: 'old', changes: { name: '新名稱' } }), /找不到/);
});
