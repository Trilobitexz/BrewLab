import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('account application service is independent from Firebase SDK and browser DOM', async () => {
  const source = await readFile(new URL('../src/application/account-session-service.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|https:\/\/www\.gstatic\.com)['"]/i);
  assert.doesNotMatch(source, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
});

test('page composition delegates Firebase record access to the application service', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /createAccountSessionService/);
  assert.doesNotMatch(source, /\bcloudRepository\b/);
  assert.doesNotMatch(source, /\.listUserRecords\s*\(/);
  assert.doesNotMatch(source, /\.upsertUserRecord\s*\(/);
  assert.doesNotMatch(source, /\.deleteUserRecord\s*\(/);
});

test('knowledge feature controller receives current state and storage through injected ports', async () => {
  const source = await readFile(new URL('../src/features/knowledge-controller.js', import.meta.url), 'utf8');
  assert.match(source, /export function createKnowledgeController/);
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(source, /\b(?:window|localStorage|navigator)\b/);
});

test('page composition delegates knowledge rendering and interactions to its feature controller', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /createKnowledgeController/);
  assert.match(source, /knowledgeController\.bind\(\)/);
  assert.doesNotMatch(source, /function\s+renderKnowledge\s*\(/);
  assert.doesNotMatch(source, /function\s+renderTroubleshooter\s*\(/);
});
