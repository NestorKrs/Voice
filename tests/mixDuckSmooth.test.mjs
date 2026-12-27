import test from 'node:test';
import assert from 'node:assert/strict';
import { duckEnvelope, DUCK_FRAME_MS, DEFAULT_DUCK } from '../src/mixDuck.js';
import { buildMixPlan } from '../src/mixPlan.js';
import { createMixEngine } from '../src/mixEngine.js';

// Batch 20261208-10 task 3. Cause A (PROVEN in docs/mixer-duck-pulse-diagnosis.md):
// hold 400 / release 500 / attack 40 one-pole envelope. Cause B (UNPROVEN):
// fake-context call-sequence characterization only (passes on the old code).
// Audible result is unproven here; only maths and call sequences are tested.

const RATE = 1000; // frameSize = round(1000 * 10 / 1000) = 10 samples = 10 ms
const R = Math.pow(10, -12 / 20);
const OVR = { attackMs: 40, holdMs: 400, releaseMs: 500 };

function tone(seconds, value) {
  return new Float32Array(Math.round(seconds * RATE)).fill(value);
}
function cat(parts) {
  const out = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}
function assertNeverRises(frames, from, to) {
  for (let i = from; i <= to; i += 1) {
    assert.ok(frames[i] <= frames[i - 1] + 1e-6, `frame ${i} rose: ${frames[i - 1]} -> ${frames[i]}`);
  }
}

test('cause A (1) with overrides: converged at the last active frame, held, then 1-exp(-1) at n=50', () => {
  // 1 s loud (frames 0..99), then silence. Hold = 40 frames (100..139 still
  // active), release from frame 140; frame 189 is release frame n=50.
  const env = duckEnvelope(cat([tone(1, 0.5), tone(1, 0)]), RATE, OVR);
  assert.ok(Math.abs(env.frames[99] - R) <= 1e-6, `frame 99 ${env.frames[99]} !== ${R}`);
  assertNeverRises(env.frames, 100, 139);
  const fraction = (env.frames[189] - R) / (1 - R);
  assert.ok(Math.abs(fraction - (1 - Math.exp(-1))) <= 1e-6, `fraction ${fraction} !== ${1 - Math.exp(-1)}`);
});

test('cause A (1) with DEFAULT_DUCK: the same hand-derived recovery (fails on the old defaults)', () => {
  const env = duckEnvelope(cat([tone(1, 0.5), tone(1, 0)]), RATE);
  assert.equal(DEFAULT_DUCK.attackMs, 40);
  assert.equal(DEFAULT_DUCK.holdMs, 400);
  assert.equal(DEFAULT_DUCK.releaseMs, 500);
  assert.ok(Math.abs(env.frames[99] - R) <= 1e-6, `frame 99 ${env.frames[99]} !== ${R}`);
  assertNeverRises(env.frames, 100, 139);
  const fraction = (env.frames[189] - R) / (1 - R);
  assert.ok(Math.abs(fraction - (1 - Math.exp(-1))) <= 1e-6, `fraction ${fraction} !== ${1 - Math.exp(-1)}`);
});

test('cause A (2): a 0.15 s gap between loud bursts never rises', () => {
  // 0.5 s loud (frames 0..49), 0.15 s gap (frames 50..64), loud again.
  const env = duckEnvelope(cat([tone(0.5, 0.5), tone(0.15, 0), tone(0.5, 0.5)]), RATE, OVR);
  assertNeverRises(env.frames, 50, 64);
  assert.ok(env.frames[64] < 0.3, `gap end frame ${env.frames[64]} not still ducked`);
});

test('cause A (3): zero times reproduce the stepwise envelope exactly (fails on the old min-1ms clamp)', () => {
  const env = duckEnvelope(cat([tone(0.2, 0.5), tone(0.2, 0)]), RATE, { attackMs: 0, holdMs: 0, releaseMs: 0 });
  assert.ok(Math.abs(env.frames[0] - R) <= 1e-6, `frame 0 ${env.frames[0]} !== ${R}`);
  assert.ok(Math.abs(env.frames[19] - R) <= 1e-6, `frame 19 ${env.frames[19]} !== ${R}`);
  assert.ok(Math.abs(env.frames[20] - 1) <= 1e-6, `frame 20 ${env.frames[20]} !== 1`);
  assert.ok(Math.abs(env.frames[39] - 1) <= 1e-6, `frame 39 ${env.frames[39]} !== 1`);
});

test('cause A (4): a quiet segment shorter than the hold keeps the duck', () => {
  // 1 s loud, 0.2 s silence (< 400 ms hold), loud again.
  const env = duckEnvelope(cat([tone(1, 0.5), tone(0.2, 0), tone(0.5, 0.5)]), RATE, OVR);
  assertNeverRises(env.frames, 100, 119);
  assert.ok(Math.abs(env.frames[119] - R) <= 1e-6, `frame 119 ${env.frames[119]} !== ${R}`);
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
      const node = { gain: makeParam(), connect() {} };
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

test('cause B characterization: setPlan with an equal plan during playback adds no duck/fade automation or sources', () => {
  const { ctx, calls } = makeFakeContext();
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: new Float32Array(10000), rate: 1000 });
  const env = { frames: new Float32Array(1000).fill(0.5), frameSize: 10 };
  const music = (duck, duckEnv) => ({ id: 'music', track: 1, offsetSec: 0, fullSec: 8, trimStartSec: 0, trimEndSec: 8, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck, duckEnv, channels: [new Float32Array(8000)], rate: 1000 });
  engine.setClips([music(true, env)], tracks());
  engine.play();
  const counts = [calls.gains.length, calls.sources.length];
  engine.setClips([music(true, env)], tracks());
  assert.deepEqual([calls.gains.length, calls.sources.length], counts);
});

test('cause B characterization: a rebuild during playback starts the duck curve at the current envelope frame', () => {
  const { ctx, calls, setTime } = makeFakeContext();
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: new Float32Array(10000), rate: 1000 });
  const frames = new Float32Array(1000);
  for (let i = 0; i < 1000; i += 1) frames[i] = i / 1000;
  const env = { frames, frameSize: 10 };
  const music = (loop, duck, duckEnv) => ({ id: 'music', track: 1, offsetSec: 0, fullSec: 8, trimStartSec: 0, trimEndSec: 8, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop, duck, duckEnv, channels: [new Float32Array(8000)], rate: 1000 });
  engine.setClips([music(false, false, null)], tracks());
  engine.play();
  setTime(5);
  engine.setClips([music(true, true, env)], tracks());
  const duckNode = calls.gains.find((g) => g.gain.events.some((e) => e.type === 'curve'));
  assert.ok(duckNode, 'expected a duck curve after the rebuild');
  const curves = duckNode.gain.events.filter((e) => e.type === 'curve');
  assert.ok(curves.length >= 1, 'expected a duck curve after the rebuild');
  // Position 5 s at 10 ms frames -> k = 500, frames[500] = 0.5 (never from 1).
  assert.equal(curves[curves.length - 1].curve[0], 0.5);
});
