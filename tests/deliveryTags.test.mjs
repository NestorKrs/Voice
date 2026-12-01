import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TAG_CATEGORIES,
  RETEST_TAGS,
  TAGS_TESTED_ON,
  allTags,
  isKnownTag,
} from '../src/deliveryTags.js';
import { TAG_RE } from '../src/directives.js';

test('categories hold exactly the listed names', () => {
  const lengths = TAG_CATEGORIES.map((c) => c.tags.length);
  assert.deepEqual(lengths, [15, 20, 12, 3, 8]);
});

test('allTags length equals the sum of the category lengths', () => {
  const sum = TAG_CATEGORIES.reduce((n, c) => n + c.tags.length, 0);
  assert.equal(allTags().length, sum);
  assert.equal(allTags().length, 58);
});

test('every tag is lowercase and unique', () => {
  const names = allTags();
  for (const t of names) assert.equal(t, t.toLowerCase());
  assert.equal(new Set(names).size, names.length);
});

test('TAG_RE matches every tag in every category', () => {
  for (const c of TAG_CATEGORIES) {
    for (const t of c.tags) {
      assert.ok(new RegExp(TAG_RE.source).test('[' + t + ']'), 'TAG_RE must match [' + t + ']');
    }
  }
});

test('no duplicate names across categories', () => {
  const names = allTags().map((t) => t.toLowerCase());
  assert.equal(new Set(names).size, names.length);
});

test('isKnownTag is case-insensitive and trims', () => {
  assert.ok(isKnownTag('Slowly'));
  assert.ok(isKnownTag('  on the verge of tears  '));
  assert.equal(isKnownTag('nope'), false);
  assert.equal(isKnownTag(''), false);
});

test('RETEST_TAGS are not in allTags', () => {
  const names = allTags();
  for (const t of RETEST_TAGS) assert.equal(names.includes(t), false);
});

test('TAGS_TESTED_ON is the model the owner tested on', () => {
  assert.equal(TAGS_TESTED_ON, 'heygen/heygen-voice-1-turbo:free');
});

test('inputs are never mutated', () => {
  const snapshot = JSON.stringify(TAG_CATEGORIES);
  allTags();
  isKnownTag('slowly');
  assert.equal(JSON.stringify(TAG_CATEGORIES), snapshot);
});
test('TAGS_TESTED_ON equals the HeyGen model id', () => {
  assert.equal(TAGS_TESTED_ON, 'heygen/heygen-voice-1-turbo:free');
});
