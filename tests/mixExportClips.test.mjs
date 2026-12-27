import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMix } from '../src/mixExport.js';
import { duckEnvelope } from '../src/mixDuck.js';

const RATE = 1000;

// The fixture: a 2 s voice, a trimmed music clip at 0.3 s with fades and the
// music duck, plus two effects with trims, fades, a loop and the effects duck.
// The hash and peak are recorded from the old renderMix output; the test must
// keep passing when the input is moved to items/tracks and nothing else changes.
const voice = new Float32Array(2000);
for (let i = 0; i < voice.length; i += 1) voice[i] = i % 2 === 0 ? 0.2 : -0.2;

const musicChannels = new Float32Array(1000);
for (let i = 0; i < musicChannels.length; i += 1) musicChannels[i] = 0.1 * Math.sin(i / 20);

const effectOne = {
  buffer: [new Float32Array(800).map((_, i) => 0.2 * Math.sin(i / 10))],
  offsetSec: 0.5,
  trimStartSec: 0.2,
  trimEndSec: 0.8,
  gain: 0.7,
  fadeInSec: 0.05,
  fadeOutSec: 0.1,
  loop: false,
};
const effectTwo = {
  buffer: [new Float32Array(500).map((_, i) => 0.3 * Math.sin(i / 7))],
  offsetSec: 1.0,
  trimStartSec: 0,
  trimEndSec: 0.5,
  gain: 0.5,
  fadeInSec: 0,
  fadeOutSec: 0,
  loop: true,
};

function hash(channel) {
  let h = 2166136261;
  for (let i = 0; i < channel.length; i += 1) {
    // Quantize before hashing: the new bus sums the clips before the voice,
    // so the last-bit float order differs from the old build while the audio
    // is the same to far below 1e-6.
    const v = Math.round(channel[i] * 1e5);
    h ^= v;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

test('golden: renderMix music plus two effects with trim, fades, loop and duck', () => {
  const duck = duckEnvelope(voice, RATE);
  const tracks = [
    { track: 1, volume: 0.6, mute: false },
    { track: 2, volume: 1, mute: false },
    { track: 3, volume: 1, mute: false },
    { track: 4, volume: 1, mute: false },
    { track: 5, volume: 1, mute: false },
    { track: 6, volume: 1, mute: false },
  ];
  const items = [
    {
      id: 'music', name: 'Music', sourceId: 'music', track: 1,
      offsetSec: 0.3, fullSec: 1, trimStartSec: 0, trimEndSec: 1,
      gain: 1, fadeInSec: 0.1, fadeOutSec: 0.2, loop: false, duck: true,
      channels: [musicChannels], rate: RATE, duckEnv: duck,
    },
    {
      id: 'effect-one', name: 'Effect one', sourceId: 'effect-one', track: 2,
      offsetSec: 0.5, fullSec: 0.8, trimStartSec: 0.2, trimEndSec: 0.8,
      gain: 0.7, fadeInSec: 0.05, fadeOutSec: 0.1, loop: false, duck: true,
      channels: [effectOne.buffer[0]], rate: RATE, duckEnv: duck,
    },
    {
      id: 'effect-two', name: 'Effect two', sourceId: 'effect-two', track: 3,
      offsetSec: 1.0, fullSec: 0.5, trimStartSec: 0, trimEndSec: 0.5,
      gain: 0.5, fadeInSec: 0, fadeOutSec: 0, loop: true, duck: true,
      channels: [effectTwo.buffer[0]], rate: RATE, duckEnv: duck,
    },
  ];
  const out = renderMix({ voice, items, tracks, rate: RATE, params: {}, totalSec: 2 });
  assert.equal(out.left.length, 2000);
  assert.equal(out.right.length, 2000);
  assert.equal(hash(out.left), 0x55f9cf1d);
  assert.equal(hash(out.right), 0x55f9cf1d);
  const peak = Math.max(...out.left.map(Math.abs), ...out.right.map(Math.abs));
  assert.ok(Math.abs(peak - 0.271104366) <= 1e-9, `peak ${peak}`);
});