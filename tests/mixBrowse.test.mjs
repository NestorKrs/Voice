import test from 'node:test';
import assert from 'node:assert/strict';
import { filterEntries, isAudioName, isMediaName } from '../src/mixBrowse.js';

const entries = [
  { name: 'a.mp3', kind: 'file' },
  { name: 'b.MP4', kind: 'file' },
  { name: 'c.m4v', kind: 'file' },
  { name: 'd.mov', kind: 'file' },
  { name: 'e.webm', kind: 'file' },
  { name: 'f.txt', kind: 'file' },
  { name: 'sub', kind: 'directory' },
];

test('filterEntries keeps video files as well as audio files and directories', () => {
  assert.deepEqual(filterEntries(entries, '').map((entry) => entry.name), ['a.mp3', 'b.MP4', 'c.m4v', 'd.mov', 'e.webm', 'sub']);
});

test('filterEntries still drops a file that is neither audio nor video', () => {
  const kept = filterEntries(entries, '');
  assert.equal(kept.some((entry) => entry.name === 'f.txt'), false);
  assert.equal(isMediaName('f.txt'), false);
  assert.equal(isAudioName('f.txt'), false);
});

test('filterEntries keeps directories even when the query matches nothing', () => {
  assert.deepEqual(filterEntries(entries, 'zzz').map((entry) => entry.name), ['sub']);
});

test('filterEntries applies the query case-insensitively to video and audio', () => {
  assert.deepEqual(filterEntries(entries, 'mp').map((entry) => entry.name), ['a.mp3', 'b.MP4', 'sub']);
  assert.deepEqual(filterEntries(entries, 'M4V').map((entry) => entry.name), ['c.m4v', 'sub']);
  assert.deepEqual(filterEntries(entries, 'webm').map((entry) => entry.name), ['e.webm', 'sub']);
});

test('filterEntries returns a new array and never mutates its input', () => {
  const snapshot = entries.map((entry) => entry.name);
  const kept = filterEntries(entries, '');
  assert.notEqual(kept, entries);
  assert.deepEqual(entries.map((entry) => entry.name), snapshot);
});

test('filterEntries tolerates a null or non-array list', () => {
  assert.deepEqual(filterEntries(null, ''), []);
  assert.deepEqual(filterEntries(undefined, 'q'), []);
});