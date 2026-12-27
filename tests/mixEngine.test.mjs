import test from 'node:test';
import assert from 'node:assert/strict';
import { createMixEngine } from '../src/mixEngine.js';

// Retargeted to the clip engine: the music is a track-1 clip, the plan
// parameters live on that clip, and setClips diffs so unchanged clips keep
// playing. The old setPlan/setSfx API is gone.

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
      const node = { kind: 'gain', gain: makeParam(), connectedTo: null, disconnects: 0, connect(target) { node.connectedTo = target; }, disconnect() { node.disconnects += 1; node.connectedTo = null; } };
      calls.gains.push(node);
      return node;
    },
    createBuffer(channels, length, sampleRate) {
      const buf = { channels, length, sampleRate, copies: [], data: [] };
      buf.copyToChannel = (array, index) => { buf.copies.push({ index, length: array.length }); buf.data[index] = array.slice(0); };
      buf.getChannelData = (index) => buf.data[index] || new Float32Array(length);
      calls.buffers.push(buf);
      return buf;
    },
    createBufferSource() {
      const src = {
        kind: 'source', buffer: null, loop: false, loopStart: 0, loopEnd: 0, onended: null,
        connects: [], starts: [], stops: 0, disconnects: 0,
        connect(target) { src.connects.push(target); },
        start(...args) { src.starts.push(args); },
        stop() { src.stops += 1; },
        disconnect() { src.disconnects += 1; },
      };
      calls.sources.push(src);
      return src;
    },
    createDynamicsCompressor() {
      return { kind: 'compressor', threshold: makeParam(), knee: makeParam(), ratio: makeParam(), attack: makeParam(), release: makeParam(), connectedTo: null, connect(target) { this.connectedTo = target; }, disconnect() { this.connectedTo = null; } };
    },
  };
  return { ctx, calls, setTime(v) { currentTime = v; } };
}

function tracks(musicGain = 1) {
  return [
    { track: 1, volume: musicGain, mute: false },
    ...Array.from({ length: 5 }, (_, i) => ({ track: i + 2, volume: 1, mute: false })),
  ];
}

function setup(opts = {}) {
  const {
    musicStartSec = 0, trimStartSec = 0, trimEndSec = MUSIC_LEN / RATE,
    fadeInSec = 0, fadeOutSec = 0, loop = false, duck = false, duckEnv = null,
    musicGain = 1, voiceLen = VOICE_LEN, musicLen = MUSIC_LEN, musicChannels = null,
  } = opts;
  const fake = makeFakeContext();
  const engine = createMixEngine({ createContext: () => fake.ctx });
  engine.load({ voice: new Float32Array(voiceLen), rate: RATE });
  const music = {
    id: 'music', track: 1, offsetSec: musicStartSec,
    fullSec: musicLen / RATE, trimStartSec, trimEndSec,
    gain: 1, fadeInSec, fadeOutSec, loop, duck,
    channels: musicChannels || [new Float32Array(musicLen)],
    rate: RATE, duckEnv,
  };
  engine.setClips([music], tracks(musicGain));
  return { engine, ...fake, music, tracks: () => tracks(musicGain) };
}

function musicSource(calls) {
  return calls.sources.find((s) => s.buffer && s.buffer.length === MUSIC_LEN) || calls.sources[1];
}

function musicGain(calls) {
  return musicSource(calls).connects[0];
}

function eventsOfType(node, type) {
  return node.gain.events.filter((e) => e.type === type);
}

test('load builds a mono voice buffer and a two-channel music buffer', () => {
  const { engine, calls } = setup({ musicChannels: [new Float32Array(MUSIC_LEN), new Float32Array(MUSIC_LEN)] });
  assert.equal(calls.buffers.length, 2);
  assert.equal(calls.buffers[0].channels, 1);
  assert.equal(calls.buffers[0].length, VOICE_LEN);
  assert.equal(calls.buffers[1].channels, 2);
  assert.equal(calls.buffers[1].length, MUSIC_LEN);
  assert.equal(calls.buffers[1].copies.length, 2);
  assert.equal(engine.getState().hasMusic, true);
});

test('play starts the voice at 0 and the music with a delayed whenSec and offset 0', () => {
  const { engine, calls } = setup({ musicStartSec: 3 });
  engine.play();
  assert.deepEqual(calls.sources[0].starts[0], [0, 0]);
  assert.deepEqual(calls.sources[1].starts[0], [3, 0]);
});

test('play with a trim start offsets into the music buffer', () => {
  const { engine, calls } = setup({ trimStartSec: 2, trimEndSec: 8 });
  engine.play();
  const music = calls.sources[1];
  assert.deepEqual(music.starts[0], [0, 0]);
  assert.equal(music.buffer.length, MUSIC_LEN - 2000, 'the trimmed buffer starts at the trim');
});

test('position advances with currentTime and stops at durationSec', () => {
  const { engine, setTime } = setup();
  engine.play();
  setTime(5);
  assert.equal(engine.getPosition(), 5);
  setTime(50);
  assert.equal(engine.getPosition(), 10);
});

test('pause freezes the position and stops both sources', () => {
  const { engine, calls, setTime } = setup();
  engine.play();
  setTime(5);
  engine.pause();
  assert.equal(engine.getState().status, 'paused');
  assert.equal(engine.getPosition(), 5);
  assert.equal(calls.sources[0].stops, 1);
  assert.equal(calls.sources[1].stops, 1);
  setTime(8);
  assert.equal(engine.getPosition(), 5);
});

test('resuming starts both sources again at the paused position', () => {
  const { engine, calls, setTime } = setup();
  engine.play();
  setTime(5);
  engine.pause();
  const before = calls.sources.length;
  engine.play();
  assert.equal(calls.sources.length, before + 2);
  assert.equal(engine.getState().status, 'playing');
  assert.deepEqual(calls.sources[before].starts[0], [5, 5]);
});

test('seek while playing restarts both sources at the new position', () => {
  const { engine, calls } = setup();
  engine.play();
  const before = calls.sources.length;
  engine.seek(4);
  assert.equal(calls.sources.length, before + 2);
  assert.deepEqual(calls.sources[before].starts[0], [0, 4]);
  assert.equal(engine.getState().status, 'playing');
});

test('a looping music source has loop true and loopEnd equal to the music seconds', () => {
  const { engine, calls } = setup({ loop: true });
  engine.play();
  const music = calls.sources[1];
  assert.equal(music.loop, true);
  assert.equal(music.loopEnd, 8);
  assert.equal(music.loopStart, 0);
});

test('the fade list is applied with setValueAtTime then linearRampToValueAtTime in order', () => {
  const { engine, calls } = setup({ fadeInSec: 2, fadeOutSec: 2 });
  engine.play();
  const fadeNode = musicGain(calls);
  const events = fadeNode.gain.events.filter((e) => e.type !== 'cancel');
  assert.deepEqual(events.map((e) => e.type), ['set', 'ramp', 'ramp', 'ramp']);
  assert.deepEqual(events.map((e) => e.v), [0, 1, 1, 0]);
  assert.deepEqual(events.map((e) => e.t), [0, 2, 6, 8]);
});

test('the duck curve is applied with setValueCurveAtTime and the right duration', () => {
  const { engine, calls } = setup({ duck: true, duckEnv: { frames: new Float32Array(1000).fill(0.5), frameSize: 10 } });
  engine.play();
  const duckNode = calls.gains.find((g) => g.gain.events.some((e) => e.type === 'curve'));
  assert.ok(duckNode, 'a duck node exists');
  const curves = eventsOfType(duckNode, 'curve');
  assert.equal(curves.length, 1);
  assert.equal(curves[0].curve.length, 800);
  assert.equal(curves[0].d, 7.99);
});

test('a clip without duck has unity gain and no duck curve', () => {
  const { engine, calls } = setup();
  engine.play();
  const clipGain = musicGain(calls);
  assert.equal(clipGain.gain.events.filter((e) => e.type === 'curve').length, 0);
  assert.equal(clipGain.gain.value, 1);
});

test('setClips with only a gain change while playing creates no new source and updates the gain', () => {
  const { engine, calls, music } = setup();
  engine.play();
  const countAfterPlay = calls.sources.length;
  const voiceSource = calls.sources[0];
  const clipGain = musicGain(calls);
  engine.setClips([{ ...music, offsetSec: 0, trimStartSec: 0, trimEndSec: MUSIC_LEN / RATE, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false }], tracks(0.25));
  assert.equal(calls.sources.length, countAfterPlay, 'no new source for a gain change');
  assert.equal(calls.sources[0], voiceSource, 'the voice keeps playing');
  const sets = eventsOfType(clipGain, 'set');
  assert.equal(sets[sets.length - 1].v, 0.25);
});

test('setClips with an unchanged plan while playing creates no new source or buffer', () => {
  const { engine, calls, music } = setup();
  engine.play();
  const sourcesBefore = calls.sources.length;
  const buffersBefore = calls.buffers.length;
  engine.setClips([music], tracks(1));
  assert.equal(calls.sources.length, sourcesBefore, 'no new source for an unchanged plan');
  assert.equal(calls.buffers.length, buffersBefore, 'no new buffer for an unchanged plan');
  assert.equal(calls.sources[0].starts.length, 1, 'the voice keeps its single start');
});

test('setClips with a changed offset while playing restarts only the music', () => {
  const { engine, calls, music } = setup();
  engine.play();
  const voiceSource = calls.sources[0];
  const before = calls.sources.length;
  engine.setClips([{ ...music, offsetSec: 2 }], tracks());
  assert.equal(calls.sources.length, before + 1);
  assert.equal(calls.sources[0], voiceSource);
  assert.equal(voiceSource.starts.length, 1);
});

test('natural end of the voice calls onEnd once and sets status idle', () => {
  const { engine, calls } = setup();
  let ended = 0;
  engine.setOnEnd(() => { ended += 1; });
  engine.play();
  calls.sources[0].onended();
  assert.equal(ended, 1);
  assert.equal(engine.getState().status, 'idle');
  assert.equal(engine.getState().position, 10);
});

test('a stale source onended after a seek does nothing', () => {
  const { engine, calls } = setup();
  let ended = 0;
  engine.setOnEnd(() => { ended += 1; });
  engine.play();
  const staleEnd = calls.sources[0].onended;
  engine.seek(4);
  staleEnd();
  assert.equal(ended, 0);
  assert.equal(engine.getState().status, 'playing');
});

test('play before load returns false', () => {
  const fake = makeFakeContext();
  const engine = createMixEngine({ createContext: () => fake.ctx });
  assert.equal(engine.play(), false);
});

test('no music plays the voice only', () => {
  const fake = makeFakeContext();
  const e = createMixEngine({ createContext: () => fake.ctx });
  e.load({ voice: new Float32Array(VOICE_LEN), rate: RATE });
  e.setClips([], tracks());
  e.play();
  assert.equal(fake.calls.sources.length, 1);
  assert.equal(e.getState().hasMusic, false);
});

test('close calls ctx.close and resets the state', () => {
  const fake = makeFakeContext();
  const e = createMixEngine({ createContext: () => fake.ctx });
  e.load({ voice: new Float32Array(VOICE_LEN), rate: RATE });
  e.setClips([], tracks());
  e.close();
  assert.equal(fake.calls.closed, 1);
  assert.equal(e.getState().status, 'idle');
  assert.equal(e.getState().durationSec, 0);
});

test('latency is subtracted from the position', () => {
  const fake = makeFakeContext();
  fake.ctx.outputLatency = 0.5;
  const engine = createMixEngine({ createContext: () => fake.ctx });
  engine.load({ voice: new Float32Array(VOICE_LEN), rate: RATE });
  engine.setClips([], tracks());
  engine.play();
  fake.setTime(5);
  assert.equal(engine.getPosition(), 4.5);
});

test('inputs are not modified', () => {
  const fake = makeFakeContext();
  const e = createMixEngine({ createContext: () => fake.ctx });
  const voice = new Float32Array(VOICE_LEN).fill(0.1);
  const channel = new Float32Array(MUSIC_LEN).fill(0.2);
  const voiceCopy = voice.slice();
  const channelCopy = channel.slice();
  e.load({ voice, rate: RATE });
  e.setClips([{ id: 'music', track: 1, offsetSec: 0, fullSec: MUSIC_LEN / RATE, trimStartSec: 0, trimEndSec: MUSIC_LEN / RATE, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false, channels: [channel], rate: RATE }], tracks());
  assert.deepEqual(Array.from(voice), Array.from(voiceCopy));
  assert.deepEqual(Array.from(channel), Array.from(channelCopy));
});

test('setVolume clamps to 0..1 and sets master.gain.value at currentTime', () => {
  const fake = makeFakeContext();
  const e = createMixEngine({ createContext: () => fake.ctx });
  e.load({ voice: new Float32Array(VOICE_LEN), rate: RATE });
  fake.ctx.currentTime = 12.5;
  e.setVolume(0.7);
  const master = fake.calls.gains[1];
  assert.ok(master, 'master gain must exist');
  assert.equal(master.gain.value, 0.7);
  assert.ok(master.gain.events.some((ev) => ev.type === 'set' && ev.v === 0.7 && ev.t === 12.5));
});

test('setVolume clamps below 0 to 0 and above 1 to 1', () => {
  const fake = makeFakeContext();
  const e = createMixEngine({ createContext: () => fake.ctx });
  e.load({ voice: new Float32Array(VOICE_LEN), rate: RATE });
  e.setVolume(-0.5);
  const master = fake.calls.gains[1];
  assert.equal(master.gain.value, 0);
  fake.ctx.currentTime = 1;
  e.setVolume(1.5);
  assert.equal(master.gain.value, 1);
});

test('setVolume is a no-op before load (no master)', () => {
  const fake = makeFakeContext();
  const e = createMixEngine({ createContext: () => fake.ctx });
  e.setVolume(0.5);
  assert.equal(fake.calls.gains.length, 0);
});