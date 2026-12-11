import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, Timestamp, updateDoc as sdkUpdateDoc } from 'firebase/firestore';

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
    syncRevision: 1,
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
    syncRevision: 1,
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
    syncRevision: 1,
    ...overrides
  };
}

function validSettings(overrides = {}) {
  return {
    locale: 'zh-TW',
    sensoryMode: 'simple',
    timezone: 'Asia/Taipei',
    weightUnit: 'g',
    temperatureUnit: 'C',
    dose: 15,
    water: 240,
    temp: 92,
    time: 165,
    dripper: 'Hario V60',
    updatedAt: Timestamp.now(),
    syncRevision: 1,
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
    syncRevision: 1,
    ...overrides
  };
}

async function updateDoc(reference, data) {
  const current = await getDoc(reference);
  const revision = current.data()?.syncRevision ?? 0;
  return sdkUpdateDoc(reference, { ...data, syncRevision: revision + 1 });
}

test('owner can create, archive, restore, and read a bean', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const reference = doc(database, 'users/alice/beans/bean-1');
  await assertSucceeds(setDoc(reference, validBean()));
  await assertSucceeds(updateDoc(reference, { archivedAt: Timestamp.now() }));
  await assertSucceeds(updateDoc(reference, { archivedAt: null }));
  await assertSucceeds(getDoc(reference));
});

test('sync revisions must advance sequentially and deletions use validated tombstones', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const reference = doc(database, 'users/alice/beans/versioned');
  const initial = validBean();
  await assertSucceeds(setDoc(reference, initial));
  await assertFails(sdkUpdateDoc(reference, { name: 'stale overwrite', syncRevision: 1, updatedAt: Timestamp.now() }));
  await assertFails(sdkUpdateDoc(reference, { name: 'skipped overwrite', syncRevision: 3, updatedAt: Timestamp.now() }));
  await assertFails(deleteDoc(reference));
  await assertSucceeds(setDoc(reference, {
    createdAt: initial.createdAt,
    updatedAt: Timestamp.now(),
    syncRevision: 2,
    deletedAt: Timestamp.now()
  }));
  const deleted = await getDoc(reference);
  assert.equal(deleted.data().syncRevision, 2);
  assert.ok(deleted.data().deletedAt instanceof Timestamp);
  assert.deepEqual(Object.keys(deleted.data()).sort(), ['createdAt', 'deletedAt', 'syncRevision', 'updatedAt']);
});

test('legacy documents without syncRevision can be upgraded once from revision zero', async () => {
  const reference = doc(testEnvironment.authenticatedContext('alice').firestore(), 'users/alice/beans/legacy-revision');
  const legacy = validBean({ name: '舊版咖啡豆' });
  delete legacy.syncRevision;
  await testEnvironment.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'users/alice/beans/legacy-revision'), legacy);
  });
  await assertSucceeds(sdkUpdateDoc(reference, { name: '升級後咖啡豆', syncRevision: 1, updatedAt: Timestamp.now() }));
  const upgraded = await getDoc(reference);
  assert.equal(upgraded.data().syncRevision, 1);
  await assertFails(sdkUpdateDoc(reference, { name: '舊 revision 再次覆蓋', syncRevision: 1, updatedAt: Timestamp.now() }));
});

test('versioned tombstones can be restored across every user data collection', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const cases = [
    ['beans', 'bean-tombstone', validBean()],
    ['recipes', 'recipe-tombstone', validRecipe()],
    ['brews', 'brew-tombstone', validBrew()],
    ['settings', 'settings-tombstone', validSettings()],
    ['experiments', 'experiment-tombstone', validExperiment()]
  ];

  for (const [collectionName, id, data] of cases) {
    const reference = doc(database, `users/alice/${collectionName}/${id}`);
    await assertFails(setDoc(doc(database, `users/alice/${collectionName}/${id}-live-with-deleted-at`), {
      ...data,
      deletedAt: Timestamp.now()
    }));
    await assertSucceeds(setDoc(reference, data));
    await assertFails(updateDoc(reference, { deletedAt: Timestamp.now() }));
    const tombstone = {
      updatedAt: Timestamp.now(),
      syncRevision: 2,
      deletedAt: Timestamp.now(),
      ...(data.createdAt ? { createdAt: data.createdAt } : {})
    };
    await assertSucceeds(setDoc(reference, tombstone));
    await assertFails(deleteDoc(reference));
    const restored = await getDoc(reference);
    assert.deepEqual(Object.keys(restored.data()).sort(), Object.keys(tombstone).sort(), `${collectionName} tombstone retains metadata only`);
    await assertSucceeds(setDoc(reference, { ...data, updatedAt: Timestamp.now(), syncRevision: 3 }));
    const restoredRecord = await getDoc(reference);
    assert.equal(restoredRecord.data().deletedAt, undefined, `${collectionName} document is visible after restoration`);
    assert.equal(restoredRecord.data().syncRevision, 3, `${collectionName} revision advances for each transition`);
  }
});

test('bean archive marker must be a timestamp or null', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  await assertFails(setDoc(doc(database, 'users/alice/beans/bad-archive'), validBean({ archivedAt: 'yesterday' })));
});

test('bean optional text and roast date fields are typed and bounded', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const invalid = [
    { roaster: 42 },
    { origin: 'x'.repeat(161) },
    { flavorNotes: 'x'.repeat(501) },
    { notes: false },
    { roastDate: 'yesterday' }
  ];
  for (const [index, override] of invalid.entries()) {
    await assertFails(setDoc(doc(database, `users/alice/beans/invalid-optional-${index}`), validBean(override)));
  }
});

test('unchanged legacy bean fields remain editable while invalid changes are rejected', async () => {
  const reference = doc(testEnvironment.authenticatedContext('alice').firestore(), 'users/alice/beans/legacy-long-text');
  await testEnvironment.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'users/alice/beans/legacy-long-text'), validBean({ origin: 'x'.repeat(161), roastDate: 'legacy-date' }));
  });
  await assertSucceeds(updateDoc(reference, { notes: '補上備註', updatedAt: Timestamp.now() }));
  await assertFails(updateDoc(reference, { origin: 'y'.repeat(162), updatedAt: Timestamp.now() }));
});

test('users cannot read another account bean', async () => {
  const database = testEnvironment.authenticatedContext('bob').firestore();
  await assertFails(getDoc(doc(database, 'users/alice/beans/bean-1')));
});

test('unauthenticated and other users cannot create or update any account data collection', async () => {
  const owner = testEnvironment.authenticatedContext('alice').firestore();
  const otherUser = testEnvironment.authenticatedContext('bob').firestore();
  const anonymous = testEnvironment.unauthenticatedContext().firestore();
  const cases = [
    ['beans', 'bean-write-check', validBean(), { name: '更新測試豆' }],
    ['recipes', 'recipe-write-check', validRecipe(), { name: '更新測試模板' }],
    ['brews', 'brew-write-check', validBrew(), { tastingNotes: '更新測試筆記' }],
    ['settings', 'settings-write-check', validSettings(), { temp: 93 }],
    ['experiments', 'experiment-write-check', validExperiment(), { notes: '更新測試實驗' }]
  ];

  for (const [collectionName, id, data, changes] of cases) {
    const path = `users/alice/${collectionName}/${id}`;
    await assertFails(setDoc(doc(otherUser, path), data), `${collectionName}: another user cannot create`);
    await assertFails(setDoc(doc(anonymous, path), data), `${collectionName}: unauthenticated create is denied`);
    const ownerReference = doc(owner, path);
    await assertSucceeds(setDoc(ownerReference, data));

    const update = { ...changes, updatedAt: Timestamp.now(), syncRevision: 2 };
    await assertFails(sdkUpdateDoc(doc(otherUser, path), update), `${collectionName}: another user cannot update`);
    await assertFails(sdkUpdateDoc(doc(anonymous, path), update), `${collectionName}: unauthenticated update is denied`);
  }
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

test('recipe grinder and bean reference fields are typed and bounded', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const invalid = [
    { beanId: { id: 'bean-1' } },
    { grinderName: 'x'.repeat(121) },
    { grindSetting: 8 }
  ];
  for (const [index, override] of invalid.entries()) {
    await assertFails(setDoc(doc(database, `users/alice/recipes/invalid-optional-${index}`), validRecipe(override)));
  }
});

test('unchanged legacy recipe grinder values do not block other edits', async () => {
  const reference = doc(testEnvironment.authenticatedContext('alice').firestore(), 'users/alice/recipes/legacy-grinder');
  await testEnvironment.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'users/alice/recipes/legacy-grinder'), validRecipe({ grinderName: 'x'.repeat(121) }));
  });
  await assertSucceeds(updateDoc(reference, { name: '更新模板名稱', updatedAt: Timestamp.now() }));
  await assertFails(updateDoc(reference, { grinderName: 'y'.repeat(122), updatedAt: Timestamp.now() }));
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

test('brew legacy ratio snapshots must be numeric and between 0 and 500', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const valid = doc(database, 'users/alice/brews/valid-ratio');
  await assertSucceeds(setDoc(valid, validBrew({ ratio: 500 })));
  await assertSucceeds(setDoc(doc(database, 'users/alice/brews/valid-small-ratio'), validBrew({ ratio: 0.01 })));
  await assertFails(updateDoc(valid, { ratio: 501 }));

  const invalidRatios = [0, -1, 501, '16', null, { value: 16 }];
  for (const [index, ratio] of invalidRatios.entries()) {
    await assertFails(setDoc(doc(database, `users/alice/brews/invalid-ratio-${index}`), validBrew({ ratio })));
  }
});

test('brew enforces the shared 10-tag limit for new records', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  await assertSucceeds(setDoc(doc(database, 'users/alice/brews/max-fields'), validBrew({
    grinderName: 'g'.repeat(120),
    tastingNotes: 'n'.repeat(3000),
    flavorTags: Array.from({ length: 10 }, () => 't'.repeat(80))
  })));
  const invalid = [
    { grinderName: 12 },
    { tastingNotes: 'x'.repeat(3001) },
    { flavorTags: ['莓果', 3] },
    { flavorTags: ['x'.repeat(81)] },
    { flavorTags: Array.from({ length: 11 }, () => '風味') }
  ];
  for (const [index, override] of invalid.entries()) {
    await assertFails(setDoc(doc(database, `users/alice/brews/invalid-fields-${index}`), validBrew(override)));
  }
});

test('unchanged legacy brew text and flavor tags remain editable', async () => {
  const reference = doc(testEnvironment.authenticatedContext('alice').firestore(), 'users/alice/brews/legacy-long-fields');
  const legacyTags = ['x'.repeat(81), ...Array.from({ length: 10 }, (_, index) => `舊標籤${index}`)];
  await testEnvironment.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'users/alice/brews/legacy-long-fields'), validBrew({
      grinderName: 'x'.repeat(121),
      tastingNotes: 'x'.repeat(3001),
      flavorTags: legacyTags
    }));
  });
  await assertSucceeds(updateDoc(reference, { overallRating: 5, updatedAt: Timestamp.now() }));
  await assertFails(updateDoc(reference, { flavorTags: [{ unsafe: true }, ...legacyTags.slice(1)], updatedAt: Timestamp.now() }));
  await assertSucceeds(updateDoc(reference, { flavorTags: legacyTags.slice(1), updatedAt: Timestamp.now() }));
});

test('settings optional grinder fields are typed and bounded', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  await assertFails(setDoc(doc(database, 'users/alice/settings/invalid-grinder'), validSettings({ grinder: 9 })));
  await assertFails(setDoc(doc(database, 'users/alice/settings/invalid-grind'), validSettings({ grind: 'x'.repeat(121) })));
});

test('unchanged legacy settings grinder values do not block preference updates', async () => {
  const reference = doc(testEnvironment.authenticatedContext('alice').firestore(), 'users/alice/settings/preferences');
  await testEnvironment.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'users/alice/settings/preferences'), validSettings({ grinder: 'x'.repeat(121) }));
  });
  await assertSucceeds(updateDoc(reference, { temp: 93, updatedAt: Timestamp.now() }));
  await assertFails(updateDoc(reference, { grind: 'y'.repeat(121), updatedAt: Timestamp.now() }));
});

test('settings rules accept supported time zones and display units', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const reference = doc(database, 'users/alice/settings/preferences');
  await assertSucceeds(setDoc(reference, validSettings({ timezone: 'America/Los_Angeles', weightUnit: 'oz', temperatureUnit: 'F' })));
  await assertSucceeds(updateDoc(reference, { timezone: 'Europe/Paris', weightUnit: 'g', temperatureUnit: 'C', updatedAt: Timestamp.now() }));
});

test('settings rules accept both supported interface locales', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  await assertSucceeds(setDoc(doc(database, 'users/alice/settings/locale-en'), validSettings({ locale: 'en-US' })));
  await assertSucceeds(setDoc(doc(database, 'users/alice/settings/locale-zh'), validSettings({ locale: 'zh-TW' })));
});

test('settings rules accept advanced sensory mode and legacy settings without that field', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const reference = doc(database, 'users/alice/settings/advanced-sensory');
  await assertSucceeds(setDoc(reference, validSettings({ sensoryMode: 'advanced' })));
  const legacy = validSettings();
  delete legacy.sensoryMode;
  await assertSucceeds(setDoc(doc(database, 'users/alice/settings/legacy-sensory'), legacy));
});

test('settings rules reject unsupported locale, time zone, and units', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const invalid = [
    { timezone: 'Mars/Olympus' },
    { weightUnit: 'lb' },
    { temperatureUnit: 'K' },
    { locale: 'fr-FR' },
    { sensoryMode: 'cva-official' }
  ];
  for (const [index, override] of invalid.entries()) {
    await assertFails(setDoc(doc(database, `users/alice/settings/invalid-${index}`), validSettings(override)));
  }
});

test('owner can create, update, and read a brew experiment; deletion is versioned', async () => {
  const database = testEnvironment.authenticatedContext('alice').firestore();
  const reference = doc(database, 'users/alice/experiments/experiment-1');
  const experiment = validExperiment();
  await assertSucceeds(setDoc(reference, experiment));
  await assertSucceeds(updateDoc(reference, { notes: '固定粉量與濾杯，只改變水溫', updatedAt: Timestamp.now() }));
  await assertSucceeds(getDoc(reference));
  await assertFails(updateDoc(reference, { deletedAt: Timestamp.now(), updatedAt: Timestamp.now() }));
  await assertSucceeds(setDoc(reference, {
    createdAt: experiment.createdAt,
    updatedAt: Timestamp.now(),
    syncRevision: 3,
    deletedAt: Timestamp.now()
  }));
  await assertFails(deleteDoc(reference));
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
