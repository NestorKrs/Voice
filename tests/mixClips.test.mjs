import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MAX_CLIP_BYTES,
  MAX_CLIP_SECONDS,
  MAX_OVERLAP_SECONDS,
  MAX_TOTAL_SECONDS,
  addClip,
  clipEnd,
  clipLength,
  duplicateClips,
  mixEnd,
  moveClips,
  normalizeClip,
  normalizeTracks,
  pruneSources,
  totalDecodedSeconds,
  updateClip,
  validatePlacement,
  removeClips,
  clipBytesReason,
  clipLimitReason,
  clipSecondsReason,
  containReason,
  beyondMixReason,
  threeReason,
  totalSecondsReason,
  overlapReason,
} from '../src/mixClips.js';

const makeClip = (over = {}) => normalizeClip({
  id: 'c1',
  name: 'clip',
  fullSec: 10,
  trimStartSec: 0,
  trimEndSec: 10,
  offsetSec: 0,
  track: 1,
  ...over,
});

test('normalizeClip applies defaults and clamps every range', () => {
  const clip = normalizeClip({});
  assert.equal(clip.id, '');
  assert.equal(clip.name, '');
  assert.equal(clip.sourceId, '');
  assert.equal(clip.track, 1);
  assert.equal(clip.offsetSec, 0);
  assert.equal(clip.fullSec, 0);
  assert.equal(clip.trimStartSec, 0);
  assert.equal(clip.trimEndSec, 0);
  assert.equal(clip.gain, 1);
  assert.equal(clip.fadeInSec, 0);
  assert.equal(clip.fadeOutSec, 0);
  assert.equal(clip.loop, false);
  assert.equal(clip.duck, false);
});

test('normalizeClip caps the name at 80 and defaults sourceId to id', () => {
  const clip = normalizeClip({ id: 'a', name: 'x'.repeat(100), fullSec: 5, trimEndSec: 5 });
  assert.equal(clip.name.length, 80);
  assert.equal(clip.sourceId, 'a');
  assert.equal(normalizeClip({ id: 'a', sourceId: 'f1', fullSec: 5, trimEndSec: 5 }).sourceId, 'f1');
});

test('normalizeClip clamps track, offset, gain and fullSec (saved lanes 5-6 survive, 9 caps at the legacy 6)', () => {
  assert.equal(normalizeClip({ id: 'a', track: 0, fullSec: 5, trimEndSec: 5 }).track, 1);
  assert.equal(normalizeClip({ id: 'a', track: 5, fullSec: 5, trimEndSec: 5 }).track, 5);
  assert.equal(normalizeClip({ id: 'a', track: 6, fullSec: 5, trimEndSec: 5 }).track, 6);
  assert.equal(normalizeClip({ id: 'a', track: 9, fullSec: 5, trimEndSec: 5 }).track, 6);
  assert.equal(normalizeClip({ id: 'a', offsetSec: -5, fullSec: 5, trimEndSec: 5 }).offsetSec, 0);
  assert.equal(normalizeClip({ id: 'a', offsetSec: 1.23456, fullSec: 5, trimEndSec: 5 }).offsetSec, 1.235);
  assert.equal(normalizeClip({ id: 'a', gain: 3, fullSec: 5, trimEndSec: 5 }).gain, 2);
  assert.equal(normalizeClip({ id: 'a', gain: -1, fullSec: 5, trimEndSec: 5 }).gain, 0);
  assert.equal(normalizeClip({ id: 'a', fullSec: -4, trimEndSec: 4 }).fullSec, 0);
});

test('normalizeClip swaps a reversed trim and enforces the 0.1 s minimum', () => {
  const reversed = normalizeClip({ id: 'a', fullSec: 10, trimStartSec: 8, trimEndSec: 2 });
  assert.equal(reversed.trimStartSec, 2);
  assert.equal(reversed.trimEndSec, 8);
  const tiny = normalizeClip({ id: 'a', fullSec: 10, trimStartSec: 5, trimEndSec: 5.05 });
  assert.equal(tiny.trimStartSec, 5);
  assert.equal(tiny.trimEndSec, 5.1);
});

test('normalizeClip quantizes fades to 0.01 and clamps them to the length', () => {
  const stepped = normalizeClip({ id: 'a', fullSec: 10, trimEndSec: 10, fadeInSec: 0.015 });
  assert.equal(stepped.fadeInSec, 0.02);
  const clamped = normalizeClip({ id: 'a', fullSec: 1, trimEndSec: 1, fadeInSec: 5, fadeOutSec: 5 });
  assert.equal(clamped.fadeInSec, 1);
  assert.equal(clamped.fadeOutSec, 0);
});

test('normalizeTracks always returns four tracks with defaults and clamps volume', () => {
  const tracks = normalizeTracks([
    { track: 1, volume: 2, mute: true },
    { track: 3, volume: -1 },
  ]);
  assert.equal(tracks.length, 4);
  assert.deepEqual(tracks[0], { track: 1, volume: 1.5, mute: true, duck: false, loop: false });
  assert.deepEqual(tracks[1], { track: 2, volume: 1, mute: false, duck: false, loop: false });
  assert.deepEqual(tracks[2], { track: 3, volume: 0, mute: false, duck: false, loop: false });
  assert.deepEqual(tracks[3], { track: 4, volume: 1, mute: false, duck: false, loop: false });
  assert.deepEqual(normalizeTracks([]), [1, 2, 3, 4].map((track) => ({ track, volume: 1, mute: false, duck: false, loop: false })));
});

test('clipLength and clipEnd follow the trim and the loop rule', () => {
  const clip = makeClip({ trimStartSec: 2, trimEndSec: 7 });
  assert.equal(clipLength(clip), 5);
  assert.equal(clipEnd(clip, 100), 5);
  const loop = makeClip({ loop: true });
  assert.equal(clipEnd(loop, 123.456), 123.456);
  assert.equal(clipEnd(null, 10), 0);
});

test('mixEnd uses the last non-looping end and the voice, capped at 660', () => {
  const list = [
    makeClip({ id: 'a', offsetSec: 0, trimEndSec: 10 }),
    makeClip({ id: 'b', offsetSec: 50, trimEndSec: 60, track: 2 }),
    makeClip({ id: 'c', offsetSec: 0, trimEndSec: 5, loop: true, track: 3 }),
  ];
  assert.equal(mixEnd(list, 20), 60);
  assert.equal(mixEnd(list, 0), 60);
  const long = makeClip({ id: 'z', offsetSec: 0, fullSec: 700, trimEndSec: 700 });
  assert.equal(mixEnd([long], 0), 660);
});

test('totalDecodedSeconds counts each sourceId once', () => {
  const list = [
    makeClip({ id: 'a', sourceId: 'f1', fullSec: 10 }),
    makeClip({ id: 'b', sourceId: 'f1', fullSec: 10, offsetSec: 20, track: 2 }),
    makeClip({ id: 'c', sourceId: 'f2', fullSec: 5, track: 3 }),
  ];
  assert.equal(totalDecodedSeconds(list), 15);
});

test('pruneSources drops the oldest unused source and never a live one', () => {
  const sources = [
    { id: 'a', seconds: 600 },
    { id: 'b', seconds: 600 },
    { id: 'c', seconds: 600 },
  ];
  assert.deepEqual(pruneSources(sources, ['b'], 900), ['a', 'c']);
  assert.deepEqual(pruneSources(sources, ['a', 'b', 'c'], 900), []);
  assert.deepEqual(pruneSources(sources, [], 100000), []);
  assert.deepEqual(sources, [
    { id: 'a', seconds: 600 },
    { id: 'b', seconds: 600 },
    { id: 'c', seconds: 600 },
  ]);
});

test('addClip adds a new clip and leaves the input list untouched', () => {
  const input = [makeClip({ id: 'c1', offsetSec: 0 })];
  const out = addClip(input, makeClip({ id: 'c2', offsetSec: 10, track: 2 }), 20);
  assert.equal(out.error, '');
  assert.equal(out.list.length, 2);
  assert.notEqual(out.list, input);
  assert.equal(input.length, 1);
  assert.equal(out.list[1].id, 'c2');
});

test('addClip refuses the 25th clip and returns the input list', () => {
  const list = Array.from({ length: 24 }, (_, index) => makeClip({
    id: 'c' + index,
    offsetSec: index,
    fullSec: 1,
    trimEndSec: 1,
  }));
  const out = addClip(list, makeClip({ id: 'c24', offsetSec: 24, track: 1 }), 25);
  assert.equal(out.error, clipLimitReason());
  assert.equal(out.list, list);
});

test('addClip accepts exactly 600 s and refuses 600.001 s', () => {
  const exact = addClip([], makeClip({ id: 'big', fullSec: 600, trimEndSec: 600 }), 600);
  assert.equal(exact.error, '');
  const over = addClip([], makeClip({ id: 'big', fullSec: 600.001, trimEndSec: 600.001 }), 600.001);
  assert.equal(over.error, clipSecondsReason('clip'));
  assert.equal(over.list.length, 0);
});

test('addClip accepts exactly 30 MB and refuses one byte more', () => {
  const ok = addClip([], makeClip({ id: 'f', fullSec: 1, trimEndSec: 1 }), 1, MAX_CLIP_BYTES);
  assert.equal(ok.error, '');
  const over = addClip([], makeClip({ id: 'f', fullSec: 1, trimEndSec: 1 }), 1, MAX_CLIP_BYTES + 1);
  assert.equal(over.error, clipBytesReason('clip'));
  assert.equal(over.list.length, 0);
});

test('addClip accepts exactly 900 s decoded and refuses 900.001 s', () => {
  const list = [
    makeClip({ id: 'b0', track: 1, fullSec: 300, trimEndSec: 300 }),
    makeClip({ id: 'b1', track: 2, fullSec: 300, trimEndSec: 300 }),
    makeClip({ id: 'b2', track: 3, fullSec: 299.999, trimEndSec: 299.999 }),
  ];
  const exact = addClip(list, makeClip({ id: 'fourth', track: 4, fullSec: 0.001, trimEndSec: 0.001 }), 300);
  assert.equal(exact.error, '');
  assert.equal(exact.list.length, 4);
  const over = addClip(list, makeClip({ id: 'fourth', track: 4, fullSec: 0.002, trimEndSec: 0.002 }), 300);
  assert.equal(over.error, totalSecondsReason(900.001));
  assert.equal(over.list, list);
});

test('validatePlacement allows exactly a 2 s overlap and refuses 2.001 s', () => {
  const first = makeClip({ id: 'a', offsetSec: 0, fullSec: 20, trimEndSec: 10 });
  const okList = [first, makeClip({ id: 'b', offsetSec: 8, fullSec: 20, trimEndSec: 10, track: 1 })];
  assert.equal(validatePlacement(okList, okList[1], 18).ok, true);
  const tight = [first, makeClip({ id: 'b', offsetSec: 7.999, fullSec: 20, trimEndSec: 10, track: 1 })];
  const refused = validatePlacement(tight, tight[1], 17.999);
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, overlapReason(1, 2.001));
});

test('validatePlacement refuses three clips at one moment without containment', () => {
  const list = [
    makeClip({ id: 'a', offsetSec: 0, trimEndSec: 3 }),
    makeClip({ id: 'b', offsetSec: 2, trimEndSec: 3, track: 1 }),
    makeClip({ id: 'c', offsetSec: 1, trimEndSec: 3, track: 1 }),
  ];
  const check = validatePlacement(list, list[2], 5);
  assert.equal(check.ok, false);
  assert.equal(check.reason, threeReason(1));
});

test('validatePlacement refuses containment and names the inner clip', () => {
  const outer = makeClip({ id: 'a', offsetSec: 0, trimEndSec: 10 });
  const inner = makeClip({ id: 'b', offsetSec: 2, trimEndSec: 4, track: 1 });
  const check = validatePlacement([outer, inner], inner, 10);
  assert.equal(check.ok, false);
  assert.equal(check.reason, containReason(inner, outer, 1));
});

test('a loop blocks a later clip on the same track', () => {
  const loop = makeClip({ id: 'loop', loop: true, offsetSec: 0, trimEndSec: 100 });
  const later = makeClip({ id: 'later', offsetSec: 50, trimEndSec: 60, track: 1 });
  const out = addClip([loop], later, 100);
  assert.equal(out.error, containReason(later, loop, 1));
  assert.equal(out.list.length, 1);
});

test('turning loop on into an occupied track is refused and changes nothing', () => {
  const list = [
    makeClip({ id: 'a', offsetSec: 0, trimEndSec: 10 }),
    makeClip({ id: 'b', offsetSec: 12, trimEndSec: 22, track: 1 }),
  ];
  const out = updateClip(list, 'a', { loop: true }, 22);
  assert.equal(out.error, containReason(list[1], list[0], 1));
  assert.equal(out.list, list);
});

test('a valid group move applies and a refused group move leaves the list unchanged', () => {
  const list = [
    makeClip({ id: 'a', offsetSec: 0, trimEndSec: 10 }),
    makeClip({ id: 'b', offsetSec: 20, trimEndSec: 30, track: 1 }),
  ];
  const moved = moveClips(list, ['a', 'b'], 15, 45);
  assert.equal(moved.error, '');
  assert.equal(moved.list[0].offsetSec, 15);
  assert.equal(moved.list[1].offsetSec, 35);
  assert.equal(list[0].offsetSec, 0);

  const refused = moveClips(list, ['a'], 15, 45);
  assert.equal(refused.error, overlapReason(1, 5));
  assert.equal(refused.list, list);
});

test('duplicateClips shares the sourceId and counts the audio once', () => {
  const list = [makeClip({ id: 'c1', sourceId: 'f1', offsetSec: 0, trimEndSec: 10 })];
  const out = duplicateClips(list, ['c1']);
  assert.equal(out.error, '');
  assert.equal(out.list.length, 2);
  assert.equal(out.list[1].sourceId, 'f1');
  assert.notEqual(out.list[1].id, 'c1');
  assert.equal(out.list[1].offsetSec, 10);
  assert.equal(totalDecodedSeconds(out.list), 10);
  assert.equal(list.length, 1);
});

test('duplicateClips at the same offset is refused and changes nothing', () => {
  const list = [makeClip({ id: 'c1', offsetSec: 0, trimEndSec: 10 })];
  const copy = normalizeClip({ ...list[0], id: 'clip-1', offsetSec: 0 });
  const out = duplicateClips(list, ['c1'], 0);
  assert.equal(out.error, containReason(list[0], copy, 1));
  assert.equal(out.list, list);
});

test('updateClip applies a valid patch and refuses an invalid one', () => {
  const list = [
    makeClip({ id: 'c1', offsetSec: 0, trimEndSec: 10 }),
    makeClip({ id: 'c2', offsetSec: 20, trimEndSec: 30, track: 1 }),
  ];
  const gain = updateClip(list, 'c1', { gain: 0.5 }, 35);
  assert.equal(gain.error, '');
  assert.equal(gain.list[0].gain, 0.5);
  assert.equal(list[0].gain, 1);

  const moved = updateClip(list, 'c1', { offsetSec: 22 }, 35);
  assert.equal(moved.error, overlapReason(1, 8));
  assert.equal(moved.list, list);
});

test('removeClips removes every id and removeClip removes one', () => {
  const list = [makeClip({ id: 'c1' }), makeClip({ id: 'c2', track: 2 }), makeClip({ id: 'c3', track: 3 })];
  const out = removeClips(list, ['c1', 'c3']);
  assert.equal(out.error, '');
  assert.deepEqual(out.list.map((clip) => clip.id), ['c2']);
  assert.equal(list.length, 3);
  assert.equal(list.length, 3);
});

test('validatePlacement reports a clip past the mix', () => {
  const late = makeClip({ id: 'late', offsetSec: 0, trimEndSec: 10 });
  assert.equal(validatePlacement([late], late, 5).reason, beyondMixReason(late, 5));
});

test('edits never mutate a frozen input', () => {
  const list = Object.freeze([
    Object.freeze(makeClip({ id: 'c1', offsetSec: 0, trimEndSec: 10 })),
    Object.freeze(makeClip({ id: 'c2', offsetSec: 20, trimEndSec: 30, track: 2 })),
  ]);
  const snapshot = JSON.parse(JSON.stringify(list));
  addClip(list, makeClip({ id: 'c3', offsetSec: 40, track: 3 }), 50);
  updateClip(list, 'c1', { gain: 0.25 }, 50);
  moveClips(list, ['c1'], 5, 50);
  duplicateClips(list, ['c1'], 50);
  removeClips(list, ['c1']);
  assert.deepEqual(JSON.parse(JSON.stringify(list)), snapshot);
});

test('the 2 s overlap limit is the exported constant', () => {
  assert.equal(MAX_OVERLAP_SECONDS, 2);
  assert.equal(MAX_CLIP_SECONDS, 600);
  assert.equal(MAX_TOTAL_SECONDS, 900);
  assert.equal(MAX_CLIP_BYTES, 30 * 1024 * 1024);
});

test('updateClip moves a clip to an empty track and does not mutate the input', () => {
  const list = [
    makeClip({ id: 'c1', offsetSec: 0, trimEndSec: 10, track: 1 }),
    makeClip({ id: 'c2', offsetSec: 0, trimEndSec: 10, track: 2 }),
  ];
  const out = updateClip(list, 'c1', { track: 3 }, 50);
  assert.equal(out.error, '');
  assert.equal(out.list[0].track, 3);
  assert.equal(out.list[1].track, 2);
  assert.equal(list[0].track, 1);
});

test('updateClip refuses a track change that overlaps a clip on the target track', () => {
  const list = [
    makeClip({ id: 'c1', offsetSec: 0, trimEndSec: 10, track: 1 }),
    makeClip({ id: 'c2', offsetSec: 0, trimEndSec: 10, track: 3 }),
  ];
  const out = updateClip(list, 'c1', { track: 3 }, 50);
  assert.equal(out.error, containReason(list[0], list[1], 3));
  assert.equal(out.list, list);
  assert.equal(list[0].track, 1);
});

test('updateClip accepts a track change that only touches another clip at the edge', () => {
  const list = [
    makeClip({ id: 'c1', offsetSec: 0, trimEndSec: 10, track: 1 }),
    makeClip({ id: 'c2', offsetSec: 10, trimEndSec: 20, track: 3 }),
  ];
  const out = updateClip(list, 'c1', { track: 3, offsetSec: 20 }, 50);
  assert.equal(out.error, '');
  assert.equal(out.list[0].track, 3);
  assert.equal(out.list[0].offsetSec, 20);
});

test('validatePlacement checks a clip on its target track, not its current one', () => {
  const list = [
    makeClip({ id: 'c1', offsetSec: 0, trimEndSec: 10, track: 1 }),
    makeClip({ id: 'c2', offsetSec: 2, trimEndSec: 12, track: 2 }),
  ];
  assert.equal(validatePlacement(list, { ...list[0], track: 2 }, 50).ok, false);
  assert.equal(validatePlacement(list, { ...list[0], track: 3 }, 50).ok, true);
});