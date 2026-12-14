import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_PROVIDERS, isFreeModel, voiceLabel } from '../src/providers.js';
import { requestSpeech } from '../src/speechClient.js';

test('every non-local built-in provider model ends in :free', () => {
  assert.ok(BUILTIN_PROVIDERS.length > 0);
  for (const p of BUILTIN_PROVIDERS) {
    if (p.local) continue;
    assert.match(p.model, /:free$/);
    assert.equal(isFreeModel(p.model), true);
  }
});

test('isFreeModel rejects a model id without :free', () => {
  assert.equal(isFreeModel('fish-audio/s2.1-pro'), false);
  assert.equal(isFreeModel('heygen/heygen-voice-1-turbo'), false);
  assert.equal(isFreeModel('fish-audio/s2.1-pro-free'), false);
  assert.equal(isFreeModel(''), false);
  assert.equal(isFreeModel(null), false);
});

test('speechClient rejects a non-free model without sending a request', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    throw new Error('network must not be used');
  };
  const r = await requestSpeech({
    apiKey: 'test-key',
    input: 'hello there',
    provider: { model: 'fish-audio/s2.1-pro', format: 'mp3' },
    fetchImpl,
  });
  assert.equal(calls, 0);
  assert.equal(r.ok, false);
  assert.equal(r.error.kind, 'bad_provider');
  assert.match(r.error.message, /free/i);
});

import { directiveSupport } from '../src/providers.js';

const DEFAULTS = { tags: 'unknown', breaks: 'unknown', breakMode: 'unknown', reasonTags: '', reasonBreaks: '' };

function byId(id) {
  return BUILTIN_PROVIDERS.find((p) => p.id === id);
}

test('directiveSupport reads the HeyGen entry', () => {
  assert.deepEqual(directiveSupport(byId('heygen')), {
    tags: 'confirmed', breaks: 'unknown', breakMode: 'unknown', reasonTags: '', reasonBreaks: '',
  });
});

test('directiveSupport reads the Fish entry', () => {
  assert.deepEqual(directiveSupport(byId('fish')), DEFAULTS);
});

test('directiveSupport gives an owner-added provider the defaults', () => {
  const custom = { id: 'custom-x', model: 'x/y-free:free', format: 'mp3', builtin: false, directives: { ...DEFAULTS } };
  assert.deepEqual(directiveSupport(custom), DEFAULTS);
  assert.deepEqual(directiveSupport({ id: 'custom-y', model: 'x/y-free:free', format: 'mp3' }), DEFAULTS);
});

test('directiveSupport falls back on a malformed field and drops extra fields', () => {
  const bad = { directives: { tags: 'maybe', breaks: 'confirmed', breakMode: 'half', reasonTags: 7, reasonBreaks: 'why', extra: 1 } };
  assert.deepEqual(directiveSupport(bad), {
    tags: 'unknown', breaks: 'confirmed', breakMode: 'unknown', reasonTags: '', reasonBreaks: 'why',
  });
});

test('directiveSupport returns the defaults for null and undefined', () => {
  assert.deepEqual(directiveSupport(null), DEFAULTS);
  assert.deepEqual(directiveSupport(undefined), DEFAULTS);
});

test('directiveSupport returns a copy that does not change the provider', () => {
  const heygen = byId('heygen');
  const got = directiveSupport(heygen);
  got.tags = 'unsupported';
  got.reasonTags = 'mutated';
  assert.equal(heygen.directives.tags, 'confirmed');
  assert.equal(heygen.directives.reasonTags, '');
});

test('the Fish Audio S3 Pro Free built-in exists as a free model', () => {
  const s3 = BUILTIN_PROVIDERS.find((p) => p.model === 'fish-audio/s3-pro:free');
  assert.ok(s3, 'Fish Audio S3 Pro Free should be a built-in provider');
  assert.equal(s3.model, 'fish-audio/s3-pro:free');
  assert.match(s3.model, /:free$/);
  assert.equal(isFreeModel(s3.model), true);
});

test('the Fish Audio S3 Pro Free built-in has unknown directive support', () => {
  const s3 = BUILTIN_PROVIDERS.find((p) => p.model === 'fish-audio/s3-pro:free');
  assert.deepEqual(directiveSupport(s3), DEFAULTS);
});

test('built-in provider ids are unique', () => {
  const ids = BUILTIN_PROVIDERS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('built-in provider order is Fish S2.1, Fish S3 Pro, HeyGen, Kokoro', () => {
  assert.deepEqual(BUILTIN_PROVIDERS.map((p) => p.id), ['fish', 'fish-s3', 'heygen', 'kokoro']);
});

const SELENE_ID = 'b347db033a6549378b48d00acb0d06cd';

test('both Fish providers have a voices list', () => {
  for (const id of ['fish', 'fish-s3']) {
    const p = byId(id);
    assert.ok(Array.isArray(p.voices), id + ' must have a voices list');
    assert.ok(p.voices.length > 0, id + ' voices list must not be empty');
  }
});

test('Selene is the seeded Fish voice with the exact 32-hex id', () => {
  for (const id of ['fish', 'fish-s3']) {
    const p = byId(id);
    const selene = p.voices.find((v) => v.name === 'Selene');
    assert.ok(selene, id + ' must list Selene');
    assert.equal(selene.id, SELENE_ID);
    assert.match(selene.id, /^[0-9a-f]{32}$/);
  }
});

test('Fish voice ids are unique within each provider', () => {
  for (const id of ['fish', 'fish-s3']) {
    const ids = byId(id).voices.map((v) => v.id);
    assert.equal(new Set(ids).size, ids.length, id + ' voice ids must be unique');
  }
});

test('HeyGen voices list is unchanged', () => {
  assert.deepEqual(byId('heygen').voices, ['nadine','tabitha','bram','gareth','noelle','meredith','sabrina','lucian','weston','vincent']);
});

test('voiceLabel shows the chosen Fish voice name, not its id', () => {
  assert.equal(voiceLabel(byId('fish'), SELENE_ID), 'Selene');
  assert.equal(voiceLabel(byId('fish-s3'), SELENE_ID), 'Selene');
});

test('voiceLabel shows the chosen HeyGen voice name', () => {
  assert.equal(voiceLabel(byId('heygen'), 'nadine'), 'nadine');
});

test('voiceLabel shows Random for an empty stored voice', () => {
  assert.equal(voiceLabel(byId('fish'), ''), 'Random');
  assert.equal(voiceLabel(byId('heygen'), ''), 'Random');
});

test('voiceLabel shows Custom ID for an id that matches no listed voice', () => {
  assert.equal(voiceLabel(byId('fish'), 'deadbeefdeadbeefdeadbeefdeadbeef'), 'Custom ID');
  assert.equal(voiceLabel(byId('heygen'), 'ghost'), 'Custom ID');
});

test('voiceLabel falls back to the provider label when it has no voice list', () => {
  const custom = { id: 'custom-x', label: 'X', name: '', model: 'x/y-free:free', format: 'mp3', voices: [] };
  assert.equal(voiceLabel(custom, ''), 'X');
  assert.equal(voiceLabel(custom, 'anything'), 'Custom ID');
});
