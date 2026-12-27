import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mixDown } from '../src/mixCore.js';
import { buildMixPlan } from '../src/mixPlan.js';
import { createMixEngine } from '../src/mixEngine.js';

// Regression tests for batch 20261208-9 task 2 (PROVEN causes 1 and 2 in
// docs/mixer-loop-duck-diagnosis.md) plus pure characterization of mixCore.
// Source-scan tests fail on the old MixerPanel; the pure/engine tests
// characterize behaviour that was already correct in the pure modules.
// Audible loop/duck cannot be proven here: only maths and call sequences.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const EPS = 1e-6;

function assertApproxArray(actual, expected) {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < expected.length; i += 1) {
    assert.ok(Math.abs(actual[i] - expected[i]) <= EPS, `sample ${i}: ${actual[i]} !== ${expected[i]}`);
  }
}

test('regression: the clips carry the combined voice+video duck envelope', () => {
  assert.ok(panel.includes("import { duckEnvelope, combineDuck, alignDuckToMix, resampleMono, gainAtSample } from './mixDuck.js';"), 'expected the mixDuck helpers');
  assert.ok(panel.includes('getCombinedDuckEnv()'), 'expected the combined envelope to be built');
  assert.ok(panel.includes('buildClipItems()'), 'the clips must be built for the engine/export');
  assert.ok(!panel.includes('buildMixPlan('), 'the old plan builder is gone');
  assert.ok(!panel.includes('engine.setPlan('), 'the old setPlan is gone');
});

test('regression: the Duck button is not disabled when on and the old title is gone', () => {
  const duckAt = panel.indexOf('aria-label="Duck the music under the voice"');
  const duck = panel.slice(panel.lastIndexOf('<button', duckAt), panel.indexOf('</button>', duckAt) + '</button>'.length);
  assert.ok(!duck.includes('disabled'), 'Duck button must stay enabled so it can be switched off');
  assert.ok(!panel.includes('Not available in the live preview yet.'), 'the not-available title is gone');
  assert.ok(panel.includes('title="Duck"'), 'expected the constant Duck title');
});

test('characterization: loop on with a negative offset wraps by modulo', () => {
  // clipPos = i - (-2) = i + 2; m = clipPos % 4 over music [0.1, 0.2, 0.3, 0.4].
  const out = mixDown({
    voice: new Float32Array(6),
    music: { channels: [Float32Array.from([0.1, 0.2, 0.3, 0.4])] },
    rate: 1000,
    options: { musicStartSamples: -2, loop: true, limit: false },
  });
  assertApproxArray(out.channels[0], [0.3, 0.4, 0.1, 0.2, 0.3, 0.4]);
});

test('characterization: loop off with a negative offset ends at the clip end', () => {
  const out = mixDown({
    voice: new Float32Array(6),
    music: { channels: [Float32Array.from([0.1, 0.2, 0.3, 0.4])] },
    rate: 1000,
    options: { musicStartSamples: -2, loop: false, limit: false },
  });
  assertApproxArray(out.channels[0], [0.3, 0.4, 0, 0, 0, 0]);
});

test('characterization: duck on follows the hand-computed default envelope', () => {
  // rate 1000 -> frameSize 10, frameMs 10. Voice constant 0.5 is loud at every
  // frame, so target = 10^(-12/20) and gain_k = target + (prev - target) *
  // exp(-10/40) (default attackMs 40), starting from prev = 1. Music is
  // constant 1, voiceGain 0.
  const target = Math.pow(10, -12 / 20);
  const coef = Math.exp(-10 / 40);
  const gains = [];
  let prev = 1;
  for (let k = 0; k < 10; k += 1) {
    const g = target + (prev - target) * coef;
    gains.push(g);
    prev = g;
  }
  const voice = new Float32Array(100).fill(0.5);
  const out = mixDown({
    voice,
    music: { channels: [new Float32Array(100).fill(1)] },
    rate: 1000,
    options: { voiceGain: 0, musicGain: 1, duck: true, limit: false },
  });
  // gainAtSample centres frame k at sample k*10+5.
  assert.ok(Math.abs(out.channels[0][5] - gains[0]) <= EPS, `sample 5: ${out.channels[0][5]} !== ${gains[0]}`);
  assert.ok(Math.abs(out.channels[0][15] - gains[1]) <= EPS, `sample 15: ${out.channels[0][15]} !== ${gains[1]}`);
  assert.ok(Math.abs(out.channels[0][95] - gains[9]) <= EPS, `sample 95: ${out.channels[0][95]} !== ${gains[9]}`);
  assert.ok(out.channels[0][95] < 0.35, 'loud voice must push the music well down');
});

test('characterization: duck off leaves the music untouched', () => {
  const out = mixDown({
    voice: new Float32Array(100).fill(0.5),
    music: { channels: [new Float32Array(100).fill(1)] },
    rate: 1000,
    options: { voiceGain: 0, musicGain: 1, duck: false, limit: false },
  });
  assertApproxArray(out.channels[0], new Array(100).fill(1));
});

// Minimal fake AudioContext shaped like tests/mixEngine.test.mjs (not edited).
function makeFakeContext() {
  const calls = { gains: [], sources: [] };
  let currentTime = 0;
  const makeParam = () => ({
    value: 0,
    events: [],
    setValueAtTime(v, t) { this.value = v; this.events.push({ type: 'set', v, t }); },
    linearRampToValueAtTime(v, t) { this.value = v; this.events.push({ type: 'ramp', v, t }); },
    setValueCurveAtTime(curve, t, d) { this.events.push({ type: 'curve', curve, t, d }); },
    cancelScheduledValues(t) { this.events.push({ type: 'cancel', t }); },
  });
  const ctx = {
    state: 'running',
    destination: {},
    outputLatency: 0,
    get currentTime() { return currentTime; },
    resume() {},
    close() {},
    createGain() {
      const node = { gain: makeParam(), disconnects: 0, connect() {}, disconnect() { node.disconnects += 1; } };
      calls.gains.push(node);
      return node;
    },
    createBuffer() { return { copyToChannel() {} }; },
    createBufferSource() {
      const src = {
        buffer: null, loop: false, loopStart: 0, loopEnd: 0, onended: null, starts: [],
        connect() {},
        start(...args) { src.starts.push(args); },
        stop() {},
      };
      calls.sources.push(src);
      return src;
    },
  };
  return { ctx, calls, setTime(v) { currentTime = v; } };
}

function tracks() {
  return [
    { track: 1, volume: 1, mute: false },
    { track: 2, volume: 1, mute: false }, { track: 3, volume: 1, mute: false },
    { track: 4, volume: 1, mute: false }, { track: 5, volume: 1, mute: false },
    { track: 6, volume: 1, mute: false },
  ];
}

function planFor(params, extra = {}) {
  return buildMixPlan({ voiceLength: 10000, musicLength: 8000, rate: 1000, params, ...extra });
}

test('characterization: toggling loop while playing rebuilds the music source at the modulo offset', () => {
  const { ctx, calls, setTime } = makeFakeContext();
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: new Float32Array(10000), rate: 1000 });
  const music = (loop) => ({ id: 'music', track: 1, offsetSec: 0, fullSec: 8, trimStartSec: 0, trimEndSec: 8, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop, duck: false, channels: [new Float32Array(8000)], rate: 1000 });
  engine.setClips([music(false)], tracks());
  engine.play();
  assert.equal(calls.sources.length, 2);
  assert.equal(calls.sources[1].loop, false);
  setTime(9);
  engine.setClips([music(true)], tracks());
  assert.equal(calls.sources.length, 3, 'a new music source must be built');
  const musicSource = calls.sources[2];
  assert.equal(musicSource.loop, true);
  assert.equal(musicSource.loopStart, 0);
  assert.equal(musicSource.loopEnd, 8);
  // Position 9 into an 8 s clip wraps to offset 1, starting now (t=9).
  assert.deepEqual(musicSource.starts[0], [9, 1]);
});

test('characterization: toggling duck while playing applies the curve, then off restores gain 1', () => {
  const { ctx, calls } = makeFakeContext();
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: new Float32Array(10000), rate: 1000 });
  const env = { frames: new Float32Array(1000).fill(0.5), frameSize: 10 };
  const music = (duck, duckEnv) => ({ id: 'music', track: 1, offsetSec: 0, fullSec: 8, trimStartSec: 0, trimEndSec: 8, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck, duckEnv, channels: [new Float32Array(8000)], rate: 1000 });
  engine.setClips([music(false, null)], tracks());
  engine.play();
  engine.setClips([music(true, env)], tracks());
  const duckNode = calls.gains.find((g) => g.gain.events.some((e) => e.type === 'curve'));
  assert.ok(duckNode, 'a duck node exists');
  const curves = duckNode.gain.events.filter((e) => e.type === 'curve');
  assert.equal(curves.length, 1);
  // duckSchedule hands over a subarray view of the frames from frame 0.
  assert.equal(curves[0].curve.length, 800);
  assert.equal(curves[0].curve[0], 0.5);
  assert.equal(curves[0].d, 7.99);
  engine.setClips([music(false, null)], tracks());
  assert.equal(calls.sources.length, 4, 'the music restarts for duck on and off');
  assert.equal(duckNode.disconnects, 1, 'the old duck node is disconnected');
});
