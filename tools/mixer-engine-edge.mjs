// Engine edge cases on a fake AudioContext (copied shape from tests/mixEngine.test.mjs).
// Dev tool: no dependency, no network. Run: node tools/mixer-engine-edge.mjs
import { createMixEngine } from '../src/mixEngine.js';
import { buildMixPlan } from '../src/mixPlan.js';

const RATE = 1000;
const VOICE_LEN = 10000; // 10 s
const MUSIC_LEN = 8000; // 8 s

function makeParam() {
  return {
    value: 0,
    events: [],
    setValueAtTime(v, t) { this.value = v; this.events.push({ type: 'set', v, t }); },
    linearRampToValueAtTime(v, t) { this.value = v; this.events.push({ type: 'ramp', v, t }); },
    setValueCurveAtTime(curve, t, d) { this.events.push({ type: 'curve', curve, t, d }); },
    cancelScheduledValues(t) { this.events.push({ type: 'cancel', t }); },
  };
}

function makeFakeContext() {
  const calls = { gains: [], buffers: [], sources: [], resumed: 0, closed: 0 };
  let currentTime = 0;
  const ctx = {
    state: 'running',
    destination: { id: 'destination' },
    outputLatency: 0,
    get currentTime() { return currentTime; },
    set currentTime(v) { currentTime = v; },
    resume() { calls.resumed += 1; },
    close() { calls.closed += 1; },
    createGain() {
      const node = { kind: 'gain', gain: makeParam(), connectedTo: null, connect(target) { node.connectedTo = target; } };
      calls.gains.push(node);
      return node;
    },
    createBuffer(channels, length, sampleRate) {
      const buf = {
        channels, length, sampleRate, copies: [],
        copyToChannel(array, index) { buf.copies.push({ index, length: array.length }); },
      };
      calls.buffers.push(buf);
      return buf;
    },
    createBufferSource() {
      const src = {
        kind: 'source', buffer: null, loop: false, loopStart: 0, loopEnd: 0, onended: null,
        connects: [], starts: [], stops: 0,
        connect(target) { src.connects.push(target); },
        start(...args) { src.starts.push(args); },
        stop() { src.stops += 1; },
      };
      calls.sources.push(src);
      return src;
    },
  };
  return { ctx, calls, setTime(v) { currentTime = v; } };
}

function planFor(params, extra = {}) {
  return buildMixPlan({ voiceLength: VOICE_LEN, musicLength: MUSIC_LEN, rate: RATE, params, ...extra });
}

const voice = () => new Float32Array(VOICE_LEN);
const music = () => ({ channels: [new Float32Array(MUSIC_LEN)] });

function scenario(name, fn) {
  try {
    const detail = fn();
    console.log(`OK ${name}${detail ? ` ${detail}` : ''}`);
  } catch (e) {
    console.log(`THROWS ${name}: ${e.message}`);
  }
}

const state = (engine) => JSON.stringify(engine.getState());

scenario('setPlan before load', () => {
  const { ctx } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.setPlan(planFor({}));
  return state(e);
});

scenario('play before load', () => {
  const { ctx } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  return `returned=${e.play()} ${state(e)}`;
});

scenario('load voice only then play pause play', () => {
  const { ctx, setTime } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.load({ voice: voice(), music: null, rate: RATE });
  e.setPlan(planFor({}));
  e.play(); setTime(3); e.pause(); e.play();
  return state(e);
});

scenario('seek to -1', () => {
  const { ctx } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.load({ voice: voice(), music: null, rate: RATE });
  e.setPlan(planFor({}));
  e.seek(-1);
  return `pos=${e.getPosition()}`;
});

scenario('seek past end', () => {
  const { ctx } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.load({ voice: voice(), music: null, rate: RATE });
  e.setPlan(planFor({}));
  e.seek(999);
  return `pos=${e.getPosition()}`;
});

scenario('seek to middle then getPosition', () => {
  const { ctx } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.load({ voice: voice(), music: null, rate: RATE });
  e.setPlan(planFor({}));
  e.seek(4);
  return `pos=${e.getPosition()}`;
});

scenario('load a second time', () => {
  const { ctx } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.load({ voice: voice(), music: music(), rate: RATE });
  e.load({ voice: voice(), music: music(), rate: RATE });
  return state(e);
});

scenario('load with music of a different rate', () => {
  const { ctx, calls } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.load({ voice: voice(), music: { channels: [new Float32Array(4000)] }, rate: RATE });
  return `buffers=${calls.buffers.length} ${state(e)}`;
});

scenario('close then play', () => {
  const { ctx } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.load({ voice: voice(), music: null, rate: RATE });
  e.close();
  return `play=${e.play()} ${state(e)}`;
});

scenario('close twice', () => {
  const { ctx, calls } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.load({ voice: voice(), music: null, rate: RATE });
  e.close(); e.close();
  return `closed=${calls.closed} ${state(e)}`;
});

scenario('setOnEnd registered then replaced', () => {
  const { ctx, calls } = makeFakeContext();
  const e = createMixEngine({ createContext: () => ctx });
  e.load({ voice: voice(), music: null, rate: RATE });
  e.setPlan(planFor({}));
  let first = 0; let second = 0;
  e.setOnEnd(() => { first += 1; });
  e.setOnEnd(() => { second += 1; });
  e.play();
  calls.sources[0].onended();
  return `first=${first} second=${second} ${state(e)}`;
});