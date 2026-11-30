import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeCuratedRecipes } from '../src/core/recipe-library.mjs';

test('adds missing curated recipes without replacing saved user recipes', () => {
  const saved = [{ id: 'custom', name: '我的配方' }, { id: 'curated-a', name: '使用者已修改的版本' }];
  const curated = [{ id: 'curated-a', name: '原始模板' }, { id: 'curated-b', name: '新增模板' }];
  assert.deepEqual(mergeCuratedRecipes(saved, curated), [
    ...saved,
    { id: 'curated-b', name: '新增模板' }
  ]);
});

test('handles missing or malformed saved collections and duplicate seed IDs', () => {
  assert.deepEqual(mergeCuratedRecipes(null, [{ id: 'one' }, { id: 'one', name: 'duplicate' }]), [{ id: 'one' }]);
  assert.deepEqual(mergeCuratedRecipes([{ id: 'mine' }], null), [{ id: 'mine' }]);
});
