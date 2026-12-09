import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AUDIO_EXTENSIONS,
  MAX_BROWSE_ENTRIES,
  isAudioName,
  sortEntries,
  filterEntries,
  capEntries,
  toggleSelection,
} from '../src/mixBrowse.js';
import { MUSIC_EXTENSIONS } from '../src/mixLoad.js';

test('browse 1: AUDIO_EXTENSIONS reuses MUSIC_EXTENSIONS', () => {
  assert.equal(AUDIO_EXTENSIONS, MUSIC_EXTENSIONS);
  assert.deepEqual([...AUDIO_EXTENSIONS], ['.mp3', '.wav', '.m4a', '.ogg']);
  assert.equal(MAX_BROWSE_ENTRIES, 500);
});

test('browse 1: isAudioName is case-insensitive', () => {
  assert.equal(isAudioName('a.WAV'), true);
  assert.equal(isAudioName('a.txt'), false);
  assert.equal(isAudioName('noext'), false);
  assert.equal(isAudioName('song.Mp3'), true);
  assert.equal(isAudioName(null), false);
});

test('browse 1: sortEntries folders first, numeric order, no mutation', () => {
  const entries = Object.freeze([
    Object.freeze({ name: 'a10.wav', kind: 'file' }),
    Object.freeze({ name: 'zeta', kind: 'directory' }),
    Object.freeze({ name: 'a2.wav', kind: 'file' }),
    Object.freeze({ name: 'Alpha', kind: 'directory' }),
  ]);
  const sorted = sortEntries(entries);
  assert.notEqual(sorted, entries);
  assert.deepEqual(sorted.map((e) => e.name), ['Alpha', 'zeta', 'a2.wav', 'a10.wav']);
  assert.deepEqual(entries.map((e) => e.name), ['a10.wav', 'zeta', 'a2.wav', 'Alpha']);
});

test('browse 1: filterEntries drops non-audio, keeps directories, filters case-insensitively', () => {
  const entries = Object.freeze([
    { name: 'Rock.MP3', kind: 'file' },
    { name: 'notes.txt', kind: 'file' },
    { name: 'docs', kind: 'directory' },
    { name: 'jazz.wav', kind: 'file' },
  ]);
  assert.deepEqual(filterEntries(entries, '').map((e) => e.name), ['Rock.MP3', 'docs', 'jazz.wav']);
  assert.deepEqual(filterEntries(entries, 'ROCK').map((e) => e.name), ['Rock.MP3', 'docs']);
  assert.deepEqual(filterEntries(entries, 'txt').map((e) => e.name), ['docs']);
  assert.equal(entries.length, 4);
});

test('browse 1: capEntries caps at 500 with hidden count', () => {
  const many = Array.from({ length: 502 }, (_, i) => ({ name: `f${i}.wav`, kind: 'file' }));
  const capped = capEntries(many);
  assert.equal(capped.entries.length, 500);
  assert.equal(capped.hidden, 2);
  assert.equal(many.length, 502);
  assert.deepEqual(capEntries(many.slice(0, 3)), { entries: many.slice(0, 3), hidden: 0 });
});

test('browse 1: toggleSelection additive toggles, plain replaces, no mutation', () => {
  const selected = Object.freeze(['a', 'b']);
  assert.deepEqual(toggleSelection(selected, 'c', true), ['a', 'b', 'c']);
  assert.deepEqual(toggleSelection(selected, 'a', true), ['b']);
  assert.deepEqual(toggleSelection(selected, 'z', false), ['z']);
  assert.deepEqual(toggleSelection([], 'x', true), ['x']);
  assert.deepEqual(toggleSelection(null, 'x', false), ['x']);
  assert.deepEqual([...selected], ['a', 'b']);
});
