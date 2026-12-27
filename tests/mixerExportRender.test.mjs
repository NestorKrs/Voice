import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMix } from '../src/mixExport.js';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

// Hand-derived (batch 20261208-11 task 4): voice mono ten samples of 0.2 at rate 10,
// music mono [0.1, 0.1] starting at 0.2 s, looping, gains 1, duck off, no fades.
// Output length = voice length (10). Samples 0-1: music not started -> 0.2.
// Samples 2-9: music sample loops 0.1,0.1,... -> 0.2 + 0.1 = 0.3 on both channels
// (mono-to-stereo rule in mixCore feeds the single music channel to both sides).
test('renderMix loop fixture: voice 0.2, music [0.1,0.1] from 0.2 s looping', () => {
  const voice = new Float32Array(10).fill(0.2);
  const tracks = [
    { track: 1, volume: 1, mute: false },
    { track: 2, volume: 1, mute: false }, { track: 3, volume: 1, mute: false },
    { track: 4, volume: 1, mute: false }, { track: 5, volume: 1, mute: false },
    { track: 6, volume: 1, mute: false },
  ];
  const music = { id: 'music', track: 1, offsetSec: 0.2, fullSec: 0.2, trimStartSec: 0, trimEndSec: 0.2, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: true, duck: false, channels: [new Float32Array([0.1, 0.1])], rate: 10 };
  const { left, right, rate } = renderMix({ voice, items: [music], tracks, rate: 10, params: {} });
  assert.equal(rate, 10);
  assert.equal(left.length, 10);
  assert.equal(right.length, 10);
  for (let i = 0; i < 10; i += 1) {
    const expected = i < 2 ? 0.2 : 0.3;
    assert.ok(near(left[i], expected), `left[${i}]=${left[i]} want ${expected}`);
    assert.ok(near(right[i], expected), `right[${i}]=${right[i]} want ${expected}`);
  }
});
