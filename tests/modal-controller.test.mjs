import assert from 'node:assert/strict';
import test from 'node:test';
import { createModalController } from '../src/features/modal-controller.js';

function makeClassList() {
  const values = new Set();
  return {
    add(value) { values.add(value); },
    remove(value) { values.delete(value); },
    toggle(value, force) {
      if (force) values.add(value);
      else values.delete(value);
    },
    contains(value) { return values.has(value); }
  };
}

function setup(weightUnit = 'g') {
  const dose = { min: '' };
  const water = { min: '' };
  const modal = {
    classList: makeClassList(),
    innerHTML: '',
    querySelectorAll(selector) { return selector === 'form' ? [{ elements: { dose, water } }] : []; }
  };
  const backdrop = { id: 'modal-backdrop', classList: makeClassList() };
  const document = { getElementById: id => id === 'modal' ? modal : backdrop };
  const controller = createModalController({ document, getWeightUnit: () => weightUnit });
  return { controller, modal, backdrop, dose, water };
}

test('opening a modal clears mounted controls, applies unit constraints, and sets simulation styling', () => {
  const { controller, modal, backdrop, dose, water } = setup('oz');
  let cleared = 0;
  controller.setTimerCleanup(() => { cleared += 1; });

  controller.open('<form>brew</form>', { simulation: true });

  assert.equal(cleared, 1);
  assert.equal(modal.innerHTML, '<form>brew</form>');
  assert.equal(modal.classList.contains('brew-simulation-modal'), true);
  assert.equal(backdrop.classList.contains('open'), true);
  assert.equal(dose.min, '0.001');
  assert.equal(water.min, '0.001');
});

test('closing clears each mounted feature once and restores the ordinary modal state', () => {
  const { controller, modal, backdrop } = setup();
  const calls = [];
  controller.open('simulation', { simulation: true });
  controller.setTimerCleanup(() => calls.push('timer'));
  controller.setSimulationCleanup(() => calls.push('simulation'));
  controller.setGrinderDialCleanup(() => calls.push('grinder'));

  controller.close();
  controller.close();

  assert.deepEqual(calls, ['timer', 'simulation', 'grinder']);
  assert.equal(modal.classList.contains('brew-simulation-modal'), false);
  assert.equal(backdrop.classList.contains('open'), false);
});

test('backdrop closes only when the backdrop itself is the event target', () => {
  const { controller, backdrop } = setup();
  controller.open('dialog');
  controller.backdropClose({ target: { id: 'modal' } });
  assert.equal(backdrop.classList.contains('open'), true);

  controller.backdropClose({ target: backdrop });
  assert.equal(backdrop.classList.contains('open'), false);
});
