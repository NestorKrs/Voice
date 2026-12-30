import test from 'node:test';
import assert from 'node:assert/strict';

import { placeClip } from '../src/mixer/placeClip.js';

test('placeClip puts a clip on track 2 when track 1 is busy at the playhead', () => {
  const lanes = [
    [{ start: 0, end: 100 }],
    [],
    [],
    [],
  ];
  assert.deepEqual(placeClip({ lanes, playhead: 20, length: 10, limit: 1000 }), { lane: 1, start: 20 });
});

test('placeClip places after the last clip on track 1 when all four are busy at the playhead', () => {
  const lanes = [
    [{ start: 0, end: 40 }],
    [{ start: 0, end: 20 }],
    [{ start: 0, end: 30 }],
    [{ start: 0, end: 25 }],
  ];
  assert.deepEqual(placeClip({ lanes, playhead: 10, length: 5, limit: 1000 }), { lane: 0, start: 40 });
});

test('placeClip returns null when every lane is full to the limit', () => {
  const lanes = [
    [{ start: 0, end: 100 }],
    [{ start: 0, end: 100 }],
    [{ start: 0, end: 100 }],
    [{ start: 0, end: 100 }],
  ];
  assert.equal(placeClip({ lanes, playhead: 0, length: 10, limit: 100 }), null);
});