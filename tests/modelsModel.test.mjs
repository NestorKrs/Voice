import test from 'node:test';
import assert from 'node:assert/strict';
import { modelVoiceChoices, modelInUse, modelDisabledReason, modelVoiceName, modelShortLabel, modelVoiceIsValid, modelStoredVoices } from '../src/modelsModel.js';
import { BUILTIN_PROVIDERS, providerLabel } from '../src/providers.js';

const fish = BUILTIN_PROVIDERS.find((p) => p.id === 'fish');
const fishS3 = BUILTIN_PROVIDERS.find((p) => p.id === 'fish-s3');
const heygen = BUILTIN_PROVIDERS.find((p) => p.id === 'heygen');
const kokoro = BUILTIN_PROVIDERS.find((p) => p.id === 'kokoro');
const providers = [fish, fishS3, heygen, kokoro];
const custom = { id: 'custom-x', label: 'X', name: '', model: 'x/y-free:free', format: 'mp3', voices: [] };

test('modelVoiceChoices lists the Fish named voices', () => {
  const { named, plain } = modelVoiceChoices(fish, []);
  assert.equal(named.length, 1);
  assert.equal(named[0].id, 'b347db033a6549378b48d00acb0d06cd');
  assert.equal(named[0].name, 'Selene');
  assert.equal(plain.length, 0);
});

test('modelVoiceChoices lists the HeyGen plain names', () => {
  const { named, plain } = modelVoiceChoices(heygen, []);
  assert.equal(named.length, 0);
  assert.equal(plain.length, 10);
  assert.ok(plain.includes('vincent'));
});

test('modelVoiceChoices uses the Kokoro voices passed in', () => {
  const { named, plain } = modelVoiceChoices(kokoro, ['af_bella', 'af_heart']);
  assert.equal(named.length, 0);
  assert.equal(plain.length, 2);
  assert.equal(plain[0], 'af_bella');
});

test('modelVoiceName shows the chosen Fish voice name, Random when empty', () => {
  assert.equal(modelVoiceName(fish, 'b347db033a6549378b48d00acb0d06cd'), 'Selene');
  assert.equal(modelVoiceName(fish, ''), 'Random');
  assert.equal(modelVoiceName(heygen, 'vincent'), 'vincent');
  assert.equal(modelVoiceName(heygen, 'ghost'), 'Custom ID');
});

test('modelInUse matches the provider and voice of the row in use', () => {
  assert.ok(modelInUse('fish', '', 'fish', ''));
  assert.ok(modelInUse('fish', 'b347db033a6549378b48d00acb0d06cd', 'fish', 'b347db033a6549378b48d00acb0d06cd'));
  assert.equal(modelInUse('fish', '', 'fish', 'b347db033a6549378b48d00acb0d06cd'), false);
  assert.equal(modelInUse('heygen', 'vincent', 'fish', ''), false);
});

test('modelDisabledReason is exact while playing or paused', () => {
  assert.equal(modelDisabledReason(true), 'Stop playback to change the voice.');
  assert.equal(modelDisabledReason(false), '');
});

test('modelShortLabel returns the short provider label for tabs and buttons', () => {
  assert.equal(modelShortLabel(fish), 'Fish 2.1');
  assert.equal(modelShortLabel(fishS3), 'Fish 3');
  assert.equal(modelShortLabel(heygen), 'HeyGen');
  assert.equal(modelShortLabel(kokoro), 'Kokoro');
  assert.equal(modelShortLabel(custom), providerLabel(custom));
});

test('modelVoiceIsValid accepts empty, listed and custom voices', () => {
  assert.ok(modelVoiceIsValid(providers, fish, '', []));
  assert.ok(modelVoiceIsValid(providers, fish, 'b347db033a6549378b48d00acb0d06cd', []));
  assert.ok(modelVoiceIsValid(providers, heygen, 'vincent', []));
  assert.ok(modelVoiceIsValid(providers, fish, 'a-typed-custom-id', []));
});

test('modelVoiceIsValid rejects label text and voices owned by another provider', () => {
  assert.equal(modelVoiceIsValid(providers, fish, 'Custom ID', []), false);
  assert.equal(modelVoiceIsValid(providers, fish, 'Random', []), false);
  assert.equal(modelVoiceIsValid(providers, fish, providerLabel(fish), []), false);
  assert.equal(modelVoiceIsValid(providers, fish, 'Selene', []), false); // a name, not an id
  assert.equal(modelVoiceIsValid(providers, fish, 'vincent', []), false); // HeyGen's voice
  assert.equal(modelVoiceIsValid(providers, heygen, 'b347db033a6549378b48d00acb0d06cd', []), false); // Fish's id
});

test('modelVoiceIsValid keeps a stored Kokoro voice before its list loads', () => {
  assert.ok(modelVoiceIsValid(providers, kokoro, 'af_bella', []));
});

test('modelVoiceIsValid validates Kokoro against its loaded list', () => {
  assert.ok(modelVoiceIsValid(providers, kokoro, 'af_bella', ['af_bella', 'af_heart']));
  assert.equal(modelVoiceIsValid(providers, kokoro, 'vincent', ['af_bella', 'af_heart']), false);
});

test('modelStoredVoices replaces invalid pairs with the default voice', () => {
  const voices = { fish: 'vincent', heygen: 'b347db033a6549378b48d00acb0d06cd', kokoro: 'af_bella' };
  const repaired = modelStoredVoices(providers, [], voices);
  assert.equal(repaired.fish, '');
  assert.equal(repaired.heygen, '');
  assert.equal(repaired.kokoro, 'af_bella'); // list empty -> kept
  assert.notEqual(repaired, voices);
});

test('modelStoredVoices keeps valid pairs and custom IDs, unchanged when nothing is invalid', () => {
  const voices = { fish: 'b347db033a6549378b48d00acb0d06cd', heygen: 'vincent' };
  const repaired = modelStoredVoices(providers, [], voices);
  assert.equal(repaired, voices);
  const withCustom = { fish: 'typed-id-99' };
  assert.equal(modelStoredVoices(providers, [], withCustom).fish, 'typed-id-99');
});
