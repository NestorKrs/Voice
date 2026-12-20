import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_FILES,
  buildLibraryView,
  formatDuration,
  isAudioName,
  matchesFilter,
  sortEntries,
} from '../src/audioLibrary.js';

test('isAudioName accepts the four extensions case-insensitively and rejects others', () => {
  assert.equal(isAudioName('A.MP3'), true);
  assert.equal(isAudioName('a.flac'), false);
  assert.equal(isAudioName('noext'), false);
  assert.equal(isAudioName('.wav'), true);
});

test('formatDuration renders m:ss and is empty for non-finite or negative', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(59.6), '1:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(600), '10:00');
  assert.equal(formatDuration(NaN), '');
  assert.equal(formatDuration(-1), '');
});

test('matchesFilter is a case-insensitive path substring and empty matches all', () => {
  const entry = { path: 'sfx/Door Slam.wav' };
  assert.equal(matchesFilter(entry, 'slam'), true);
  assert.equal(matchesFilter(entry, '  SFX '), true);
  assert.equal(matchesFilter(entry, 'xyz'), false);
  assert.equal(matchesFilter(entry, ''), true);
});

test('sortEntries name is numeric, case-insensitive and path-stable', () => {
  const entries = [
    { id: 'b10', name: 'b10.wav', path: 'b10.wav' },
    { id: 'b2', name: 'b2.wav', path: 'b2.wav' },
    { id: 'A', name: 'A.wav', path: 'A.wav' },
  ];
  assert.deepEqual(sortEntries(entries, 'name').map((e) => e.name), ['A.wav', 'b2.wav', 'b10.wav']);
});

test('sortEntries newest orders by lastModified descending then name', () => {
  const entries = [
    { id: 'old', name: 'a.wav', path: 'a.wav', lastModified: 1 },
    { id: 'new', name: 'b.wav', path: 'b.wav', lastModified: 9 },
    { id: 'mid', name: 'c.wav', path: 'c.wav', lastModified: 5 },
  ];
  assert.deepEqual(sortEntries(entries, 'newest').map((e) => e.id), ['new', 'mid', 'old']);
});

test('sortEntries duration puts known first ascending, unknown last, then name', () => {
  const entries = [
    { id: 'u1', name: 'm.wav', path: 'm.wav', durationSec: 4 },
    { id: 'u2', name: 'z.wav', path: 'z.wav' },
    { id: 'k1', name: 'a.wav', path: 'a.wav', durationSec: 2 },
    { id: 'k2', name: 'b.wav', path: 'b.wav', durationSec: 2 },
  ];
  assert.deepEqual(sortEntries(entries, 'duration').map((e) => e.id), ['k1', 'k2', 'u1', 'u2']);
});

test('sortEntries falls back to name for an unknown mode and does not mutate the input', () => {
  const entries = Object.freeze([
    { id: 'b', name: 'b.wav', path: 'b.wav' },
    { id: 'a', name: 'a.wav', path: 'a.wav' },
  ]);
  const sorted = sortEntries(entries, 'bogus');
  assert.deepEqual(sorted.map((e) => e.id), ['a', 'b']);
  assert.deepEqual(entries.map((e) => e.id), ['b', 'a']);
  assert.notEqual(sorted, entries);
});

test('buildLibraryView counts, filters and caps', () => {
  const entries = [
    { id: '1', name: 'a.wav', path: 'sfx/a.wav' },
    { id: '2', name: 'b.wav', path: 'sfx/b.wav' },
    { id: '3', name: 'c.mp3', path: 'music/c.mp3' },
    { id: '4', name: 'd.wav', path: 'music/d.wav' },
    { id: '5', name: 'e.ogg', path: 'music/e.ogg' },
  ];
  const view = buildLibraryView({ entries, filter: 'sfx', sort: 'name' });
  assert.equal(view.total, 5);
  assert.equal(view.shown, 2);
  assert.equal(view.rows.length, 2);
  assert.equal(view.capped, false);
  assert.deepEqual(view.rows.map((e) => e.id), ['1', '2']);

  const many = Array.from({ length: MAX_FILES }, (_, i) => ({
    id: String(i),
    name: 'f' + i + '.wav',
    path: 'f' + i + '.wav',
  }));
  const capped = buildLibraryView({ entries: many, filter: '', sort: 'name' });
  assert.equal(capped.capped, true);
  assert.equal(capped.total, MAX_FILES);
  assert.equal(capped.shown, MAX_FILES);
});