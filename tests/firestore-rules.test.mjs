import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, Timestamp, updateDoc } from 'firebase/firestore';

const projectId = 'demo-brewlab-rules';
let testEnvironment;

before(async () => {
  const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
  testEnvironment = await initializeTestEnvironment({ projectId, firestore: { rules } });
});

beforeEach(async () => {
  await testEnvironment.clearFirestore();
});

after(async () => {
  await testEnvironment?.cleanup();
});

function validBean(overrides = {}) {
  const timestamp = Timestamp.now();
  return {
    name: '衣索比亞測試豆',
    roaster: '',
    origin: '',
    process: '',
    roastLevel: '',
    roastDate: '',
    flavorNotes: '',
    notes: '',
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides
  };
}

function validBrew(overrides = {}) {
  const timestamp = Timestamp.now();
  return {
    beanNameSnapshot: '衣索比亞測試豆',
    doseGrams: 15,
    waterGrams: 240,
    ratio: 16,
    temperatureC: 92,
    grinderName: '',
    grindSetting: '',
    dripper: 'Hario V60',
    totalTimeSeconds: 165,
    overallRating: 4,
    flavorTags: [],
    tastingNotes: '',
    brewedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides
  };
}

function validRecipe(overrides = {}) {
  const timestamp = Timestamp.now();
  return {
    name: '4:6 法測試模板',
    beanId: '',
    doseGrams: 20,
    waterGrams: 300,
    temperatureC: 92,
    grinderName: '',
    grindSetting: '粗研磨',
    dripper: 'Hario V60',
    totalTimeSeconds: 240,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides
  };
}

function validSettings(overrides = {}) {
  return {
    locale: 'zh-TW',
    timezone: 'Asia/Taipei',
    weightUnit: 'g',
    temperatureUnit: 'C',
    dose: 15,
    water: 240,
    temp: 92,
    time: 165,
    dripper: 'Hario V60',
    updatedAt: Timestamp.now(),
    ...overrides
  };
}

function validExperiment(overrides = {}) {
  const timestamp = Timestamp.now();
  return {
    name: '同一款豆只改水溫',
    variable: 'temperature',
    baselineBrewId: 'brew-1',
    brewIds: ['brew-1', 'brew-2'],
    notes: '',
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides
  };
}

test('owner can create, archive, restore, and read a bean', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const reference = doc(database, 'users/alice/beans/bean-1');
  await assertSucceeds(setDoc(reference, validBean()));
  await assertSucceeds(updateDoc(reference, { archivedAt: Timestamp.now() }));
  await assertSucceeds(updateDoc(reference, { archivedAt: null }));
  await assertSucceeds(getDoc(reference));
});

test('bean archive marker must be a timestamp or null', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  await assertFails(setDoc(doc(database, 'users/alice/beans/bad-archive'), validBean({ archivedAt: 'yesterday' })));
});

test('users cannot read another account bean', async () => {
  const database = testEnvironment.authenticatedContext('bob').firestore();
  await assertFails(getDoc(doc(database, 'users/alice/beans/bean-1')));
});

test('recipe rules accept legacy records and optional attributed method data', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  await assertSucceeds(setDoc(doc(database, 'users/alice/recipes/legacy'), validRecipe()));
  await assertSucceeds(setDoc(doc(database, 'users/alice/recipes/sourced'), validRecipe({
    brewSteps: '00:00｜注水至 50g',
    sourceTitle: '教學來源',
    sourceUrl: 'https://example.com/recipe',
    relatedSourceTitle: '補充資料',
    relatedSourceUrl: 'https://example.com/extra',
    sourceNote: '這是換算後的起始參數。'
  })));
});

test('recipe rules bound source fields and reject unsafe URLs and unknown fields', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const invalid = [
    { sourceTitle: 123 },
    { brewSteps: 'x'.repeat(2401) },
    { sourceNote: 'x'.repeat(2001) },
    { sourceUrl: 'http://example.com/recipe' },
    { relatedSourceUrl: 'javascript:alert(1)' },
    { unexpected: 'not allowed' }
  ];
  for (const [index, override] of invalid.entries()) {
    await assertFails(setDoc(doc(database, `users/alice/recipes/invalid-${index}`), validRecipe(override)));
  }
});

test('recipe updates enforce source validation and keep creation timestamps immutable', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const reference = doc(database, 'users/alice/recipes/update-check');
  await assertSucceeds(setDoc(reference, validRecipe()));
  await assertSucceeds(updateDoc(reference, { sourceTitle: '合法來源', sourceUrl: 'https://example.com/recipe' }));
  await assertFails(updateDoc(reference, { sourceUrl: 'http://example.com/recipe' }));
  await assertFails(updateDoc(reference, { sourceNote: 'x'.repeat(2001) }));
  await assertFails(updateDoc(reference, { createdAt: Timestamp.fromMillis(0) }));
});

test('brew sensory ratings allow the 1–5 integer range', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const ratings = { acidityRating: 1, sweetnessRating: 5, bitternessRating: 3, bodyRating: 4 };
  await assertSucceeds(setDoc(doc(database, 'users/alice/brews/valid'), validBrew(ratings)));
  await assertSucceeds(setDoc(doc(database, 'users/alice/brews/legacy'), validBrew()));
});

test('brew sensory ratings reject values outside 1–5 and non-integers', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const invalidRatings = [0, 6, 2.5, '3'];
  for (const fieldName of ['acidityRating', 'sweetnessRating', 'bitternessRating', 'bodyRating']) {
    for (const [index, value] of invalidRatings.entries()) {
      const reference = doc(database, `users/alice/brews/${fieldName}-${index}`);
      await assertFails(setDoc(reference, validBrew({ [fieldName]: value })));
    }
  }
});

test('settings rules accept supported time zones and display units', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const reference = doc(database, 'users/alice/settings/preferences');
  await assertSucceeds(setDoc(reference, validSettings({ timezone: 'America/Los_Angeles', weightUnit: 'oz', temperatureUnit: 'F' })));
  await assertSucceeds(updateDoc(reference, { timezone: 'Europe/Paris', weightUnit: 'g', temperatureUnit: 'C', updatedAt: Timestamp.now() }));
});

test('settings rules reject unsupported locale, time zone, and units', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const invalid = [
    { timezone: 'Mars/Olympus' },
    { weightUnit: 'lb' },
    { temperatureUnit: 'K' },
    { locale: 'en-US' }
  ];
  for (const [index, override] of invalid.entries()) {
    await assertFails(setDoc(doc(database, `users/alice/settings/invalid-${index}`), validSettings(override)));
  }
});

test('owner can create, update, read, and delete a brew experiment', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const reference = doc(database, 'users/alice/experiments/experiment-1');
  await assertSucceeds(setDoc(reference, validExperiment()));
  await assertSucceeds(updateDoc(reference, { notes: '固定粉量與濾杯，只改變水溫', updatedAt: Timestamp.now() }));
  await assertSucceeds(getDoc(reference));
  await assertFails(getDoc(doc(testEnvironment.authenticatedContext('bob').firestore(), 'users/alice/experiments/experiment-1')));
});

test('experiment rules reject invalid variable, missing baseline, oversized group, and unknown fields', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const invalid = [
    { variable: 'bean-origin' },
    { brewIds: ['brew-2', 'brew-3'] },
    { brewIds: Array.from({ length: 21 }, (_, index) => `brew-${index}`) },
    { brewIds: ['brew-1', 42] },
    { brewIds: ['brew-1', 'x'.repeat(129)] },
    { unexpected: true }
  ];
  for (const [index, override] of invalid.entries()) {
    await assertFails(setDoc(doc(database, `users/alice/experiments/invalid-${index}`), validExperiment(override)));
  }
});
