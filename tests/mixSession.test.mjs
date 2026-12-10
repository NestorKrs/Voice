import test from 'node:test';
import assert from 'node:assert/strict';
import { SESSION_FIELDS, takeSnapshot, readSnapshot } from '../src/mixSession.js';

const buffers = new Map([['sfx-1', { name: 'riser', seconds: 2.5, channels: [new Float32Array(4)] }]]);
const values = {
  scope: 'all',
  voiceInfo: { samples: new Float32Array(10), total: 10, rate: 24000 },
  musicInfo: { name: 'bed.mp3', total: 8, rate: 24000 },
  musicTrim: { startSec: 1, endSec: 6 },
  params: { musicStartSec: 0, fadeInSec: 0, fadeOutSec: 0, duck: false },
  history: { present: { musicStartSec: 0 }, past: [], future: [] },
  sfxClips: [{ id: 'sfx-1', name: 'riser' }],
  sfxBuffers: buffers,
  voice: { samples: new Float32Array(10), rate: 24000 },
  music: { channels: [new Float32Array(8)], sampleRate: 24000, name: 'bed.mp3', seconds: 8 },
  musicFile: { name: 'bed.mp3' },
  range: { inSec: 1, outSec: 5 },
  loopPlay: true,
  browserOpen: true,
  mixView: { start: 0, span: 100 },
  sfxMasterGain: 0.8,
  sfxDuck: true,
  videoFile: { name: 'clip.mp4' },
  videoName: 'clip.mp4',
  videoDuration: 12,
  videoOffset: 1.5,
  videoMuted: false,
  videoVolume: 0.9,
  videoAudioRemoved: false,
  position: 3.5,
  blockOffsets: [],
  // extras that must never survive
  dragOffset: { x: 1 },
  playing: true,
  status: 'Loading voice...',
  engineRef: {},
};

test('takeSnapshot keeps every session field and drops extras', () => {
  const snapshot = takeSnapshot(values);
  assert.ok(snapshot);
  for (const key of SESSION_FIELDS) assert.ok(key in snapshot, 'missing ' + key);
  for (const key of ['dragOffset', 'playing', 'status', 'engineRef']) assert.ok(!(key in snapshot), 'extra kept: ' + key);
  assert.equal(Object.keys(snapshot).length, SESSION_FIELDS.length);
});

test('takeSnapshot returns a new object and leaves the input unchanged', () => {
  const snapshot = takeSnapshot(values);
  assert.notEqual(snapshot, values);
  assert.equal(snapshot.scope, values.scope);
  assert.equal(snapshot.position, 3.5);
  assert.deepEqual(Object.keys(values).sort(), Object.keys(values).sort());
  assert.equal(values.playing, true);
  assert.equal(values.status, 'Loading voice...');
  assert.equal(values.dragOffset.x, 1);
});

test('takeSnapshot copies arrays and maps so later live edits cannot leak in', () => {
  const snapshot = takeSnapshot(values);
  assert.notEqual(snapshot.sfxClips, values.sfxClips);
  assert.notEqual(snapshot.sfxBuffers, values.sfxBuffers);
  assert.ok(snapshot.sfxBuffers instanceof Map);
  snapshot.sfxClips.push({ id: 'sfx-2' });
  snapshot.sfxBuffers.set('sfx-2', {});
  assert.equal(values.sfxClips.length, 1);
  assert.equal(values.sfxBuffers.has('sfx-2'), false);
});

test('takeSnapshot returns null for a non-object', () => {
  assert.equal(takeSnapshot(null), null);
  assert.equal(takeSnapshot(undefined), null);
  assert.equal(takeSnapshot('scope'), null);
  assert.equal(takeSnapshot(4), null);
  assert.equal(takeSnapshot([]), null);
});

test('takeSnapshot with an empty object has no fields', () => {
  assert.deepEqual(takeSnapshot({}), {});
});

test('readSnapshot returns null for a non-object', () => {
  assert.equal(readSnapshot(null), null);
  assert.equal(readSnapshot(undefined), null);
  assert.equal(readSnapshot('x'), null);
  assert.equal(readSnapshot(7), null);
  assert.equal(readSnapshot([]), null);
});

test('readSnapshot copies and drops extras, keeping missing fields absent', () => {
  const snapshot = takeSnapshot(values);
  snapshot.junk = { a: 1 };
  const restored = readSnapshot(snapshot);
  assert.equal(restored.scope, 'all');
  assert.equal(restored.position, 3.5);
  assert.equal(restored.sfxBuffers instanceof Map, true);
  assert.equal(restored.sfxBuffers.get('sfx-1').name, 'riser');
  assert.equal(restored.musicFile.name, 'bed.mp3');
  assert.equal('junk' in restored, false);
  for (const key of ['dragOffset', 'playing', 'status']) assert.equal(key in restored, false);
});

test('readSnapshot never invents a missing field', () => {
  const restored = readSnapshot({ scope: 'chunk-2' });
  assert.deepEqual(restored, { scope: 'chunk-2' });
  assert.equal('voiceInfo' in restored, false);
  assert.equal('position' in restored, false);
});

test('takeSnapshot and readSnapshot agree on a full round trip', () => {
  const restored = readSnapshot(takeSnapshot(values));
  assert.equal(restored.scope, values.scope);
  assert.equal(restored.position, values.position);
  assert.equal(restored.loopPlay, true);
  assert.equal(restored.browserOpen, true);
  assert.equal(restored.sfxMasterGain, 0.8);
  assert.equal(restored.sfxDuck, true);
  assert.equal(restored.musicTrim.startSec, 1);
  assert.equal(restored.musicTrim.endSec, 6);
  assert.equal(restored.history.present.musicStartSec, 0);
  assert.equal(restored.sfxClips[0].id, 'sfx-1');
  assert.equal(restored.sfxBuffers.get('sfx-1').seconds, 2.5);
  assert.equal(restored.music.channels[0].length, 8);
});

test('undefined fields stay absent instead of being invented', () => {
  const snapshot = takeSnapshot({ scope: 'all', position: undefined, mixView: null });
  assert.equal('position' in snapshot, false);
  assert.equal('mixView' in snapshot, true);
  assert.equal(snapshot.mixView, null);
});