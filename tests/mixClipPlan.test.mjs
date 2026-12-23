import test from 'node:test';
import assert from 'node:assert/strict';

import { buildClipPlan, crossfadePoints, CROSSFADE_STEP_SEC } from '../src/mixClipPlan.js';
import { normalizeClip, normalizeTracks } from '../src/mixClips.js';

const makeClip = (over = {}) => normalizeClip({
  id: 'c1',
  name: 'clip',
  fullSec: 100,
  trimStartSec: 0,
  trimEndSec: 10,
  offsetSec: 0,
  track: 1,
  ...over,
});

const plan = (items, extra = {}) => buildClipPlan({
  items,
  tracks: normalizeTracks([]),
  voiceLength: 0,
  ...extra,
});

test('crossfadePoints includes both ends and keeps a^2 + b^2 at 1', () => {
  const { a, b } = crossfadePoints(2, 0.5);
  assert.equal(a.length, 5);
  assert.equal(b.length, 5);
  assert.equal(a[0], 1);
  assert.equal(b[0], 0);
  assert.equal(a[4], 0);
  assert.equal(b[4], 1);
  assert.ok(Math.abs(a[2] - Math.cos(Math.PI / 4)) < 1e-12);
  assert.ok(Math.abs(b[2] - Math.sin(Math.PI / 4)) < 1e-12);
  for (let i = 0; i < a.length; i += 1) {
    assert.ok(Math.abs(a[i] * a[i] + b[i] * b[i] - 1) < 1e-12, `sample ${i}`);
  }
});

test('crossfadePoints returns no points for a non-positive overlap or step', () => {
  assert.deepEqual(crossfadePoints(0, 0.5), { a: [], b: [] });
  assert.deepEqual(crossfadePoints(2, 0), { a: [], b: [] });
  assert.deepEqual(crossfadePoints(-1, 0.5), { a: [], b: [] });
});

test('crossfadePoints with a step larger than the overlap still has both ends', () => {
  const { a, b } = crossfadePoints(1, 2);
  assert.equal(a.length, 2);
  assert.equal(a[0], 1);
  assert.equal(a[1], 0);
  assert.equal(b[0], 0);
  assert.equal(b[1], 1);
});

test('a crossfade ignores the joined fades and restores them when the clips are apart', () => {
  const items = [
    makeClip({ id: 'a', offsetSec: 0, fadeOutSec: 2 }),
    makeClip({ id: 'b', offsetSec: 8, fadeInSec: 2, track: 1 }),
  ];
  const joined = plan(items, { voiceLength: 18 });
  const a = joined.items.find((clip) => clip.id === 'a');
  const b = joined.items.find((clip) => clip.id === 'b');
  assert.equal(joined.rejections.length, 0);
  assert.equal(a.fadeOutSec, 0);
  assert.equal(b.fadeInSec, 0);
  assert.equal(a.crossfades.length, 1);
  assert.deepEqual([a.crossfades[0].startSec, a.crossfades[0].endSec], [8, 10]);
  assert.equal(a.crossfades[0].curve[0], 1);
  assert.equal(a.crossfades[0].curve[a.crossfades[0].curve.length - 1], 0);
  assert.equal(b.crossfades[0].curve[0], 0);
  assert.equal(b.crossfades[0].curve[b.crossfades[0].curve.length - 1], 1);

  const apart = plan([
    makeClip({ id: 'a', offsetSec: 0, fadeOutSec: 2 }),
    makeClip({ id: 'b', offsetSec: 20, fadeInSec: 2, track: 1 }),
  ], { voiceLength: 30 });
  const apartA = apart.items.find((clip) => clip.id === 'a');
  const apartB = apart.items.find((clip) => clip.id === 'b');
  assert.equal(apartA.fadeOutSec, 2);
  assert.equal(apartB.fadeInSec, 2);
  assert.equal(apartA.crossfades.length, 0);
  assert.equal(apartB.crossfades.length, 0);
});

test('a clip with a crossfade at both ends has two regions and no effective fades', () => {
  const result = plan([
    makeClip({ id: 'p', offsetSec: 0, fadeOutSec: 2 }),
    makeClip({ id: 'm', offsetSec: 8, fadeInSec: 2, fadeOutSec: 2, track: 1 }),
    makeClip({ id: 'n', offsetSec: 16, fadeInSec: 2, track: 1 }),
  ], { voiceLength: 26 });
  assert.equal(result.rejections.length, 0);
  const p = result.items.find((clip) => clip.id === 'p');
  const m = result.items.find((clip) => clip.id === 'm');
  const n = result.items.find((clip) => clip.id === 'n');
  assert.equal(p.fadeOutSec, 0);
  assert.equal(m.fadeInSec, 0);
  assert.equal(m.fadeOutSec, 0);
  assert.equal(n.fadeInSec, 0);
  assert.equal(m.crossfades.length, 2);
  assert.deepEqual([m.crossfades[0].startSec, m.crossfades[0].endSec], [8, 10]);
  assert.deepEqual([m.crossfades[1].startSec, m.crossfades[1].endSec], [16, 18]);
  assert.equal(m.crossfades[0].curve[0], 0);
  assert.equal(m.crossfades[0].curve[m.crossfades[0].curve.length - 1], 1);
  assert.equal(m.crossfades[1].curve[0], 1);
  assert.equal(m.crossfades[1].curve[m.crossfades[1].curve.length - 1], 0);
});

test('a muted track gives track volume 0 and effective gain 0', () => {
  const tracks = normalizeTracks([{ track: 2, volume: 0.8, mute: true }]);
  const result = buildClipPlan({
    items: [makeClip({ id: 'a', track: 2, gain: 1.5 })],
    tracks,
    voiceLength: 10,
  });
  const item = result.items[0];
  assert.equal(item.gain, 1.5);
  assert.equal(item.trackVolume, 0);
  assert.equal(item.effectiveGain, 0);
  assert.equal(item.fadeInSec, 0);
});

test('a looping clip ends at the mix end', () => {
  const loop = makeClip({ id: 'loop', offsetSec: 5, loop: true, trimEndSec: 10 });
  const withMix = plan([loop], { mixDurationSec: 100 });
  assert.equal(withMix.durationSec, 100);
  assert.equal(withMix.items[0].endSec, 100);
  assert.equal(withMix.items[0].loop, true);

  const withVoice = plan([loop], { voiceLength: 100 });
  assert.equal(withVoice.durationSec, 100);
  assert.equal(withVoice.items[0].endSec, 100);
});

test('an empty list gives an empty plan and the voice length as the mix', () => {
  const empty = plan([], { voiceLength: 30 });
  assert.deepEqual(empty.items, []);
  assert.equal(empty.durationSec, 30);
  assert.deepEqual(empty.rejections, []);
});

test('a clip that fails placement is listed in rejections and left out', () => {
  const result = plan([
    makeClip({ id: 'a', offsetSec: 0, fullSec: 20, trimEndSec: 10 }),
    makeClip({ id: 'b', offsetSec: 7.999, fullSec: 20, trimEndSec: 10, track: 1 }),
  ], { voiceLength: 17.999 });
  assert.equal(result.items.length, 0);
  assert.deepEqual(result.rejections.map((entry) => entry.id).sort(), ['a', 'b']);
  assert.ok(result.rejections.every((entry) => typeof entry.reason === 'string' && entry.reason !== ''));
});

test('buildClipPlan does not mutate its input', () => {
  const items = [
    makeClip({ id: 'a', offsetSec: 0, fadeOutSec: 2 }),
    makeClip({ id: 'b', offsetSec: 8, fadeInSec: 2, track: 1 }),
  ];
  const snapshot = JSON.parse(JSON.stringify(items));
  plan(items, { voiceLength: 18 });
  assert.deepEqual(items, snapshot);
  assert.equal(CROSSFADE_STEP_SEC > 0, true);
});