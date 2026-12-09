import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { DATA_CONTRACT, EXPERIMENT_VARIABLE_KEYS } from '../src/domain/data-contract.mjs';
import { businessErrorMessage } from '../src/shared/business-error-message.js';

const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');

test('shared validation contract matches Firestore numeric, rating, tag, and experiment bounds', () => {
  assert.match(rules, new RegExp(`data\\.doseGrams is number && data\\.doseGrams > 0 && data\\.doseGrams <= ${DATA_CONTRACT.brew.doseMax}`));
  assert.match(rules, new RegExp(`data\\.waterGrams is number && data\\.waterGrams > 0 && data\\.waterGrams <= ${DATA_CONTRACT.brew.waterMax}`));
  assert.match(rules, new RegExp(`data\\.temperatureC is number && data\\.temperatureC >= ${DATA_CONTRACT.brew.temperatureMin} && data\\.temperatureC <= ${DATA_CONTRACT.brew.temperatureMax}`));
  assert.match(rules, new RegExp(`data\\.totalTimeSeconds is int && data\\.totalTimeSeconds > 0 && data\\.totalTimeSeconds <= ${DATA_CONTRACT.brew.timeMax}`));
  assert.match(rules, new RegExp(`data\\.overallRating is int && data\\.overallRating >= ${DATA_CONTRACT.brew.ratingMin} && data\\.overallRating <= ${DATA_CONTRACT.brew.ratingMax}`));
  assert.equal(DATA_CONTRACT.brew.ratioMinExclusive, 0);
  assert.equal(DATA_CONTRACT.brew.ratioMax, 500);
  assert.match(rules, new RegExp(`function validOptionalRatio\\(data\\)[\\s\\S]*?data\\.ratio is number && data\\.ratio > ${DATA_CONTRACT.brew.ratioMinExclusive} && data\\.ratio <= ${DATA_CONTRACT.brew.ratioMax}`));
  assert.match(rules, /validOptionalRatio\(data\)/);
  assert.match(rules, new RegExp(`data\\.flavorTags\\.size\\(\\) <= ${DATA_CONTRACT.flavorTags.maxRestorable}`));
  assert.match(rules, new RegExp(`tags\\[index\\]\\.size\\(\\) <= ${DATA_CONTRACT.flavorTags.maxLength}`));
  assert.match(rules, new RegExp(`ids\\.size\\(\\) >= ${DATA_CONTRACT.experiment.minBrews} && ids\\.size\\(\\) <= ${DATA_CONTRACT.experiment.maxBrews}`));
  for (const variable of EXPERIMENT_VARIABLE_KEYS) assert.match(rules, new RegExp(`'${variable}'`));
  assert.match(rules, /data\.brewIds\.hasAny\(\[data\.baselineBrewId\]\)/);
});

test('editable, backup, and new cloud writes share the flavor limit while unchanged legacy cloud data remains compatible', () => {
  assert.equal(DATA_CONTRACT.flavorTags.maxEditable, 10);
  assert.equal(DATA_CONTRACT.flavorTags.maxRestorable, 10);
  assert.match(rules, /previousData\.flavorTags\.size\(\) > 10/);
  assert.match(rules, /data\.flavorTags == previousData\.flavorTags/);
});

test('business error codes are converted to stable Traditional Chinese feedback', () => {
  assert.match(businessErrorMessage('bean-roast-date-invalid'), /有效的烘焙日期/);
  assert.match(businessErrorMessage('recipe-temperature-invalid'), /50–100°C/);
  assert.match(businessErrorMessage('brew-count'), /2 到 20/);
  assert.equal(businessErrorMessage('unknown-code', 'fallback'), 'fallback');
});
