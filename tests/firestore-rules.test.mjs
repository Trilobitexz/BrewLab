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
