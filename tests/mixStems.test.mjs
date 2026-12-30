import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMixStems } from '../src/mixStems.js';
import { duckEnvelope } from '../src/mixDuck.js';

const RATE = 1000;
const DURATION = 2;
const SAMPLES = RATE * DURATION;

const constant = (value) => new Float32Array(SAMPLES).fill(value);

const rms = (samples, from, to) => {
  let sum = 0;
  for (let i = from; i < to; i += 1) sum += samples[i] * samples[i];
  return Math.sqrt(sum / (to - from));
};

function readWavStereo(wav) {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint16(34, true), 16);
  const frames = view.getUint32(40, true) / 4;
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  for (let i = 0; i < frames; i += 1) {
    left[i] = view.getInt16(44 + i * 4, true) / 32768;
    right[i] = view.getInt16(44 + i * 4 + 2, true) / 32768;
  }
  return { left, right, rate: view.getUint32(24, true) };
}

const clip = (overrides) => ({
  id: 'clip', name: 'clip', sourceId: 'clip', track: 1, offsetSec: 0,
  fullSec: DURATION, trimStartSec: 0, trimEndSec: DURATION,
  gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false,
  channels: [constant(0.5), constant(0.5)], rate: RATE,
  ...overrides,
});

const tracks = (byTrack = {}) => Array.from({ length: 6 }, (_, index) => ({
  track: index + 1, volume: 1, mute: false, loop: false, duck: false,
  ...(byTrack[index + 1] || {}),
}));

const params = { voiceGain: 0.8, musicGain: 0.5, musicStartSec: 0, loop: false, fadeInSec: 0, fadeOutSec: 0, duck: false, videoDuck: false };

const settings = ({ voice = constant(0.2), items = [], tracks: t = tracks(), params: p = params, duckEnv = null, range = null }) => ({
  voice, items, tracks: t, params: p, duckEnv, rate: RATE, totalSec: DURATION, range,
});

test('buildMixStems renders voice, effects and music with the other groups at zero', () => {
  const voice = constant(0.2);
  const music = clip({ id: 'music', track: 1 });
  const effect = clip({ id: 'fx', track: 2, channels: [constant(0.25), constant(0.25)] });
  const stems = buildMixStems(settings({ voice, items: [music, effect], tracks: tracks({ 2: { volume: 0.5 }, 3: { volume: 0.25 } }) }));
  assert.deepEqual(stems.map((stem) => stem.name), ['mix-voice', 'mix-effects', 'mix-music']);
  const voiceStem = readWavStereo(stems[0].wav);
  const effectsStem = readWavStereo(stems[1].wav);
  const musicStem = readWavStereo(stems[2].wav);
  assert.equal(voiceStem.left.length, SAMPLES);
  assert.ok(Math.abs(rms(voiceStem.left, 0, SAMPLES) - 0.2 * 0.8) < 0.01);
  assert.ok(Math.abs(rms(effectsStem.left, 0, SAMPLES) - 0.25 * 0.5) < 0.01);
  assert.ok(Math.abs(rms(musicStem.left, 0, SAMPLES) - 0.5) < 0.01);
});

test('buildMixStems skips a group with no clips', () => {
  const voice = constant(0.2);
  const music = clip({ id: 'music', track: 1 });
  const effect = clip({ id: 'fx', track: 2, channels: [constant(0.25), constant(0.25)] });
  assert.deepEqual(buildMixStems(settings({ voice, items: [music], tracks: tracks() })).map((stem) => stem.name), ['mix-voice', 'mix-music']);
  assert.deepEqual(buildMixStems(settings({ voice, items: [effect], tracks: tracks() })).map((stem) => stem.name), ['mix-voice', 'mix-effects']);
  assert.deepEqual(buildMixStems(settings({ voice, items: [], tracks: tracks() })).map((stem) => stem.name), ['mix-voice']);
});

test('buildMixStems returns stems of the same length', () => {
  const stems = buildMixStems(settings({ voice: constant(0.2), items: [clip({ id: 'music', track: 1 }), clip({ id: 'fx', track: 3, channels: [constant(0.1), constant(0.1)] })], tracks: tracks() }));
  assert.deepEqual(stems.map((stem) => readWavStereo(stem.wav).left.length), [SAMPLES, SAMPLES, SAMPLES]);
});

test('buildMixStems does not change the settings', () => {
  const t = tracks({ 1: { volume: 0.75 }, 2: { mute: true } });
  const p = { ...params, voiceGain: 0.6 };
  const before = JSON.stringify({ t, p });
  buildMixStems(settings({ voice: constant(0.2), items: [clip({ id: 'music', track: 1 }), clip({ id: 'fx', track: 2, channels: [constant(0.25), constant(0.25)] })], tracks: t, params: p }));
  assert.equal(JSON.stringify({ t, p }), before);
});

test('buildMixStems keeps music ducking on the voice in the music-only stem', () => {
  const voice = new Float32Array(SAMPLES);
  for (let i = 0; i < SAMPLES; i += 1) {
    const sec = i / RATE;
    voice[i] = sec < 0.5 ? 0.5 : 0.001;
  }
  const duckEnv = duckEnvelope(voice, RATE);
  const music = clip({ id: 'music', track: 1, duck: true });
  const stems = buildMixStems(settings({ voice, items: [music], tracks: tracks(), duckEnv }));
  const musicStem = stems.find((stem) => stem.name === 'mix-music');
  assert.ok(musicStem);
  const decoded = readWavStereo(musicStem.wav);
  const loud = Math.min(rms(decoded.left, RATE * 0.1, RATE * 0.4), rms(decoded.left, RATE * 1.1, RATE * 1.4));
  const quiet = rms(decoded.left, RATE * 1.6, RATE * 1.9);
  assert.ok(loud < quiet * 0.5, `loud ${loud} should be well below quiet ${quiet}`);
  assert.ok(quiet > 0.4, `quiet music should be near full level, got ${quiet}`);
});