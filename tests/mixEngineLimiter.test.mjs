import test from 'node:test';
import assert from 'node:assert/strict';
import { createMixEngine } from '../src/mixEngine.js';

const RATE = 1000;
const VOICE_LEN = 10000; // 10 s

function makeParam() {
  return {
    value: 0,
    events: [],
    setValueAtTime(v, t) {
      this.value = v;
      this.events.push({ type: 'set', v, t });
    },
    linearRampToValueAtTime(v, t) {
      this.value = v;
      this.events.push({ type: 'ramp', v, t });
    },
    setValueCurveAtTime(curve, t, d) {
      this.events.push({ type: 'curve', curve, t, d });
    },
    cancelScheduledValues(t) {
      this.events.push({ type: 'cancel', t });
    },
  };
}

// Fake context that records the connect order of every node, so a test can
// prove the limiter sits between the master gain and the destination.
function makeRecordingContext() {
  const calls = { gains: [], compressors: [], connects: [], closed: 0 };
  const destination = { id: 'destination' };
  let currentTime = 0;
  const ctx = {
    state: 'running',
    destination,
    outputLatency: 0,
    get currentTime() {
      return currentTime;
    },
    resume() {},
    close() {
      calls.closed += 1;
    },
    createGain() {
      const node = {
        kind: 'gain',
        gain: makeParam(),
        connect(target) {
          calls.connects.push({ from: node, to: target });
        },
        disconnect() {},
      };
      calls.gains.push(node);
      return node;
    },
    createDynamicsCompressor() {
      const node = {
        kind: 'compressor',
        threshold: { value: 0 },
        knee: { value: 0 },
        ratio: { value: 0 },
        attack: { value: 0 },
        release: { value: 0 },
        disconnects: 0,
        connect(target) {
          calls.connects.push({ from: node, to: target });
        },
        disconnect() {
          node.disconnects += 1;
        },
      };
      calls.compressors.push(node);
      return node;
    },
    createBuffer(channels, length, sampleRate) {
      return {
        channels,
        length,
        sampleRate,
        copyToChannel() {},
      };
    },
    createBufferSource() {
      const src = {
        buffer: null,
        loop: false,
        loopStart: 0,
        loopEnd: 0,
        onended: null,
        connect() {},
        start() {},
        stop() {},
      };
      return src;
    },
  };
  return { ctx, calls };
}

test('a compressor is created with threshold -1 and ratio 20', () => {
  const { ctx, calls } = makeRecordingContext();
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: new Float32Array(VOICE_LEN), rate: RATE });
  assert.equal(calls.compressors.length, 1);
  const limiter = calls.compressors[0];
  assert.equal(limiter.threshold.value, -1);
  assert.equal(limiter.knee.value, 0);
  assert.equal(limiter.ratio.value, 20);
  assert.equal(limiter.attack.value, 0.003);
  assert.equal(limiter.release.value, 0.1);
});

test('the compressor sits between the master gain and the destination', () => {
  const { ctx, calls } = makeRecordingContext();
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: new Float32Array(VOICE_LEN), rate: RATE });
  const limiter = calls.compressors[0];
  const master = calls.gains[calls.gains.length - 1];
  const intoLimiter = calls.connects.find((c) => c.to === limiter);
  const outOfLimiter = calls.connects.find((c) => c.from === limiter);
  assert.ok(intoLimiter, 'something connects into the limiter');
  assert.equal(intoLimiter.from, master);
  assert.ok(outOfLimiter, 'the limiter connects onward');
  assert.equal(outOfLimiter.to, ctx.destination);
});

test('close() disconnects the compressor', () => {
  const { ctx, calls } = makeRecordingContext();
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: new Float32Array(VOICE_LEN), rate: RATE });
  const limiter = calls.compressors[0];
  assert.equal(limiter.disconnects, 0);
  engine.close();
  assert.equal(limiter.disconnects, 1);
});

test('without createDynamicsCompressor the engine still builds and plays', () => {
  const calls = { gains: [], buffers: [], sources: [] };
  const destination = { id: 'destination' };
  const ctx = {
    state: 'running',
    destination,
    outputLatency: 0,
    currentTime: 0,
    resume() {},
    close() {},
    createGain() {
      const node = { kind: 'gain', gain: makeParam(), connect(target) { node.connectedTo = target; } };
      calls.gains.push(node);
      return node;
    },
    createBuffer(channels, length, sampleRate) {
      const buf = { channels, length, sampleRate, copyToChannel() {} };
      calls.buffers.push(buf);
      return buf;
    },
    createBufferSource() {
      const src = { buffer: null, loop: false, onended: null, connect() {}, start() {}, stop() {} };
      calls.sources.push(src);
      return src;
    },
  };
  const engine = createMixEngine({ createContext: () => ctx });
  engine.load({ voice: new Float32Array(VOICE_LEN), rate: RATE });
  assert.equal(engine.play(), true);
  assert.equal(engine.getState().status, 'playing');
});