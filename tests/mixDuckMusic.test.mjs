// Duck on the Music lane: the engine must schedule the voice envelope at the
// playhead, and the export must only reduce the music. Every expected value is
// derived from src/mixDuck.js, not hardcoded from a run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMixEngine } from '../src/mixEngine.js';
import { buildMixPlan } from '../src/mixPlan.js';
import { duckEnvelope, gainAtSample } from '../src/mixDuck.js';
import { mixDown } from '../src/mixCore.js';

const RATE = 1000;
const DUR = 8; // 8 s
const LEN = DUR * RATE;
const BURST_START = 2.0;
const BURST_END = 3.0;

function makeParam() {
  return {
    value: 1,
    events: [],
    setValueAtTime(v, t) { this.value = v; this.events.push({ type: 'set', v, t }); },
    linearRampToValueAtTime(v, t) { this.value = v; this.events.push({ type: 'ramp', v, t }); },
    setValueCurveAtTime(curve, t, d) { this.events.push({ type: 'curve', curve: Array.from(curve), t, d }); },
    cancelScheduledValues(t) { this.events.push({ type: 'cancel', t }); },
  };
}

// Local copy of the fake context shape from tests/mixEngine.test.mjs (that file
// is not edited).
function makeFakeContext() {
  const calls = { gains: [], buffers: [], sources: [] };
  let currentTime = 0;
  const ctx = {
    state: 'running',
    destination: { id: 'destination' },
    outputLatency: 0,
    get currentTime() { return currentTime; },
    set currentTime(v) { currentTime = v; },
    resume() {},
    close() {},
    createGain() {
      const node = { kind: 'gain', gain: makeParam(), connectedTo: null, connect(target) { node.connectedTo = target; } };
      calls.gains.push(node);
      return node;
    },
    createBuffer(channels, length, sampleRate) {
      const buf = { channels, length, sampleRate, copies: [], copyToChannel(arr, index) { buf.copies.push({ index, length: arr.length }); } };
      calls.buffers.push(buf);
      return buf;
    },
    createBufferSource() {
      const src = { kind: 'source', buffer: null, loop: false, loopStart: 0, loopEnd: 0, onended: null, connects: [], starts: [], stops: 0, connect(t) { src.connects.push(t); }, start(...a) { src.starts.push(a); }, stop() { src.stops += 1; } };
      calls.sources.push(src);
      return src;
    },
    createDynamicsCompressor() {
      const p = () => makeParam();
      const node = { kind: 'compressor', threshold: p(), knee: p(), ratio: p(), attack: p(), release: p(), connectedTo: null, connect(t) { node.connectedTo = t; }, disconnect() { node.connectedTo = null; } };
      return node;
    },
  };
  return { ctx, calls, setTime(v) { currentTime = v; } };
}

// buildGraph creates voiceGain, musicGain, fadeNode, duckNode, master in that
// order (src/mixEngine.js:53-57), so the duck node is gains[3].
const duckNode = (calls) => calls.gains[3];
// (the SFX bus is the gain with a curve that is not the duck node; see the parity test)

function voiceWithBurst() {
  const voice = new Float32Array(LEN);
  for (let i = BURST_START * RATE; i < BURST_END * RATE; i += 1) voice[i] = 0.5;
  return voice;
}

const MUSIC = { channels: [new Float32Array(LEN).fill(0.2), new Float32Array(LEN).fill(0.2)] };

function envFor(voice) {
  return duckEnvelope(voice, RATE);
}

function planFor(voice, params, env) {
  return buildMixPlan({ voiceLength: voice.length, musicLength: LEN, rate: RATE, params, duck: env });
}

function start(plan, { sfx = null } = {}) {
  const { ctx, calls, setTime } = makeFakeContext();
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: voiceWithBurst(), music: MUSIC, rate: RATE });
  engine.setPlan(plan);
  if (sfx) engine.setSfx(sfx);
  engine.play();
  return { engine, ctx, calls, setTime };
}

const TRACKS = [
  { track: 1, volume: 1, mute: false },
  { track: 2, volume: 1, mute: false }, { track: 3, volume: 1, mute: false },
  { track: 4, volume: 1, mute: false }, { track: 5, volume: 1, mute: false },
  { track: 6, volume: 1, mute: false },
];

function clip(id, track, duck, duckEnv, gain = 1) {
  return {
    id, track, offsetSec: 0, fullSec: DUR, trimStartSec: 0, trimEndSec: DUR,
    gain, fadeInSec: 0, fadeOutSec: 0, loop: false, duck, duckEnv,
    channels: [new Float32Array(LEN).fill(0.2)], rate: RATE,
  };
}

function startNew(musicItem, sfxItems = []) {
  const { ctx, calls, setTime } = makeFakeContext();
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: voiceWithBurst(), rate: RATE });
  engine.setClips([musicItem, ...sfxItems], TRACKS);
  engine.play();
  return { engine, ctx, calls, setTime };
}

const curveGains = (calls) => calls.gains.filter((g) => g.gain.events.some((e) => e.type === 'curve'));
const onlyCurveGain = (calls) => curveGains(calls)[0];

// Value of a setValueCurveAtTime event at an absolute context time.
function valueAt(curve, absTime) {
  const k = ((absTime - curve.t) / curve.d) * (curve.curve.length - 1);
  if (k <= 0) return curve.curve[0];
  if (k >= curve.curve.length - 1) return curve.curve[curve.curve.length - 1];
  const i = Math.floor(k);
  const f = k - i;
  return curve.curve[i] * (1 - f) + curve.curve[i + 1] * f;
}

function lastCurve(gain) {
  const curves = gain.gain.events.filter((e) => e.type === 'curve');
  return curves.length ? curves[curves.length - 1] : null;
}

// The engine schedules the envelope sliced at the playhead, so the curve must
// be exactly the frames from that frame on.
function frameAt(env, sec) {
  return env.frames[Math.floor(sec / (env.frameSize / RATE))];
}

test('music Duck on from 0: the curve maps mix time m to ctxStart + (m - position)', () => {
  const env = envFor(voiceWithBurst());
  const { calls } = startNew(clip('music', 1, true, env));
  const curve = lastCurve(onlyCurveGain(calls));
  assert.ok(curve, 'the duck node receives a setValueCurveAtTime');
  assert.ok(Math.abs(curve.t) < 1e-9, 'from position 0 the curve starts at ctxStart 0');
  assert.deepEqual(curve.curve, Array.from(env.frames), 'from 0 the curve is the whole envelope');
  const at = (m) => curve.curve[Math.floor(m / (env.frameSize / RATE))];
  assert.ok(at(2.5) < at(4.0), '2.5 s is ducked below 4.0 s');
  let min = Infinity;
  let max = -Infinity;
  for (const v of curve.curve) { min = Math.min(min, v); max = Math.max(max, v); }
  assert.ok(min >= 0 && max <= 1, 'curve inside [0, 1], got ' + min + '..' + max);
  assert.ok(at(2.5) < 1 && at(4.0) > at(2.5), 'the burst is ducked and the release is higher');
});

test('music Duck on from 5.0: the curve starts at the playhead and covers only mix >= 5.0', () => {
  const env = envFor(voiceWithBurst());
  const { engine, calls, setTime } = startNew(clip('music', 1, true, env));
  setTime(5.0);
  engine.seek(5.0);
  const duck = curveGains(calls).slice(-1)[0];
  const curve = lastCurve(duck);
  assert.ok(curve, 'the duck node receives a new curve after the seek');
  assert.ok(Math.abs(curve.t - 5.0) < 1e-9, 'the curve starts at ctxStart 5.0, not 0');
  assert.deepEqual(curve.curve, Array.from(env.frames.subarray(500)), 'from 5.0 the curve is the envelope sliced at mix 5.0');
  assert.ok(curve.curve.length < env.frames.length, 'the curve is sliced, not the full 8 s envelope');
  assert.ok(Math.min(...curve.curve) >= frameAt(env, 5.0) - 1e-6, 'nothing below the envelope at the playhead');
});

test('music Duck off schedules no duck automation', () => {
  const { calls } = startNew(clip('music', 1, false, null));
  assert.equal(curveGains(calls).length, 0, 'no curve anywhere when Duck is off');
});

test('no non-duck automation lands on the duck node', () => {
  const env = envFor(voiceWithBurst());
  const { calls } = startNew(clip('music', 1, true, env));
  const duck = onlyCurveGain(calls);
  const kinds = duck.gain.events.map((e) => e.type);
  assert.ok(kinds.includes('curve'), 'the duck node carries the curve');
  assert.ok(!duck.gain.events.some((e) => e.type === 'ramp'), 'no ramp on the duck node');
  assert.ok(duck.gain.events.every((e) => e.type === 'curve'), 'only curve on the duck param, got ' + kinds.join(','));
});

test('music and SFX get the same envelope values for the same plan', () => {
  const env = envFor(voiceWithBurst());
  const sfx = [clip('sfx1', 2, true, env)];
  const { calls } = startNew(clip('music', 1, true, env), sfx);
  const curves = curveGains(calls).map((g) => lastCurve(g));
  assert.equal(curves.length, 2, 'the music and the SFX each carry their own duck curve');
  for (const curve of curves) assert.deepEqual(curve.curve, Array.from(env.frames), 'the curve equals the envelope');
});

test('export: ducking never raises the music and is strictly smaller inside the burst', () => {
  const voice = voiceWithBurst();
  const music = { channels: [new Float32Array(LEN).fill(0.3), new Float32Array(LEN).fill(0.3)] };
  const unducked = mixDown({ voice: new Float32Array(LEN), music, rate: RATE, options: { duck: false, voiceGain: 0 } });
  const ducked = mixDown({ voice, music, rate: RATE, options: { duck: true, voiceGain: 0 } });
  let maxIncrease = 0;
  let strictlySmallerInBurst = false;
  for (let i = 0; i < LEN; i += 1) {
    const u = Math.abs(unducked.channels[0][i]);
    const d = Math.abs(ducked.channels[0][i]);
    maxIncrease = Math.max(maxIncrease, d - u);
    if (i >= BURST_START * RATE && i < BURST_END * RATE && d < u - 1e-6) strictlySmallerInBurst = true;
  }
  assert.ok(maxIncrease <= 1e-6, 'no sample is louder when ducked, max increase ' + maxIncrease);
  assert.ok(strictlySmallerInBurst, 'the burst is strictly smaller');
});