import test from 'node:test';
import assert from 'node:assert/strict';
import { createMixEngine } from '../src/mixEngine.js';
import { buildMixPlan } from '../src/mixPlan.js';

// Local wrapper of the fake in tests/mixEngine.test.mjs (that fake is not
// edited): adds disconnect tracking, a creation log and a start/stop
// sequence log. Sound itself is unproven here; only call sequences are.
// Test 1 FAILS if the engine creates effect nodes eagerly (at load), and
// tests 2 and 10 FAIL if effects shared the music duck node.

const RATE = 10;
const VOICE_LEN = 100; // 10 s at rate 10
const MUSIC_LEN = 80; // 8 s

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
  const calls = { gains: [], buffers: [], sources: [], resumed: 0, closed: 0, creations: [], seq: [] };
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
      calls.creations.push('gain');
      const node = {
        kind: 'gain', gain: makeParam(), connectedTo: null, disconnects: 0,
        connect(target) { node.connectedTo = target; },
        disconnect() { node.disconnects += 1; node.connectedTo = null; },
      };
      calls.gains.push(node);
      return node;
    },
    createBuffer(channels, length, sampleRate) {
      calls.creations.push('buffer');
      const buf = {
        channels, length, sampleRate, copies: [],
        copyToChannel(array, index) { buf.copies.push({ index, length: array.length }); },
      };
      calls.buffers.push(buf);
      return buf;
    },
    createBufferSource() {
      calls.creations.push('source');
      const id = calls.sources.length;
      const src = {
        id, kind: 'source', buffer: null, loop: false, loopStart: 0, loopEnd: 0, onended: null,
        connects: [], starts: [], stops: 0, disconnects: 0,
        connect(target) { src.connects.push(target); },
        start(...args) { src.starts.push(args); calls.seq.push(`start#${id}`); },
        stop() { src.stops += 1; calls.seq.push(`stop#${id}`); },
        disconnect() { src.disconnects += 1; calls.seq.push(`disc#${id}`); },
      };
      calls.sources.push(src);
      return src;
    },
    createDynamicsCompressor() {
      calls.creations.push('compressor');
      const node = {
        kind: 'compressor', threshold: makeParam(), knee: makeParam(), ratio: makeParam(),
        attack: makeParam(), release: makeParam(), connectedTo: null, disconnects: 0,
        connect(target) { node.connectedTo = target; },
        disconnect() { node.disconnects += 1; node.connectedTo = null; },
      };
      return node;
    },
  };
  return { ctx, calls, setTime(v) { currentTime = v; } };
}

function setup({ voiceLen = VOICE_LEN, musicLen = MUSIC_LEN, params = {}, extra = {} } = {}) {
  const fake = makeFakeContext();
  const engine = createMixEngine({ createContext: () => fake.ctx });
  engine.load({
    voice: new Float32Array(voiceLen),
    music: { channels: [new Float32Array(musicLen)] },
    rate: RATE,
  });
  engine.setPlan(buildMixPlan({ voiceLength: voiceLen, musicLength: musicLen, rate: RATE, params, ...extra }));
  return { engine, ...fake };
}

function sfxClip(over = {}) {
  return {
    id: 'sfx-1', channels: [new Float32Array(5)], rate: RATE,
    offsetSec: 1, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, ...over,
  };
}

function close(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) <= 1e-6, `${label}: expected ${expected}, got ${actual}`);
}

function assertEvents(node, expected, label) {
  const events = node.gain.events;
  assert.equal(events.length, expected.length, `${label}: event count ${JSON.stringify(events)}`);
  expected.forEach(([type, v, t], i) => {
    assert.equal(events[i].type, type, `${label} event ${i} type`);
    if (v !== null) close(events[i].v, v, `${label} event ${i} v`);
    close(events[i].t, t, `${label} event ${i} t`);
  });
}

test('sfx 1: no setSfx creates exactly the pre-existing nodes in the pre-existing order', () => {
  const run = () => {
    const { engine, calls } = setup();
    engine.play();
    engine.pause();
    return calls;
  };
  const a = run();
  const b = run();
  const expected = ['gain', 'gain', 'gain', 'gain', 'gain', 'compressor', 'buffer', 'buffer', 'source', 'source'];
  assert.deepEqual(a.creations, expected);
  assert.deepEqual(b.creations, [...a.creations]);
  assert.equal(a.gains.length, 5); // zero sfxBus: only the five graph gains
  assert.equal(a.sources.length, 2);
});

test('sfx 2: one clip at position 0, ctx time 10, starts at 11 with a flat envelope', () => {
  const { engine, calls, setTime } = setup();
  assert.equal(engine.setSfx([sfxClip()]), 1);
  const bus = calls.gains[5];
  assert.ok(bus, 'bus created by setSfx');
  assert.equal(bus.gain.value, 1);
  assert.equal(bus.connectedTo, calls.gains[4]); // master, the node duckNode feeds
  setTime(10);
  engine.play();
  const sfxSource = calls.sources[2];
  assert.deepEqual(sfxSource.starts, [[11, 0]]);
  const clipGain = calls.gains[6];
  assert.equal(sfxSource.connects[0], clipGain);
  assert.equal(clipGain.connectedTo, bus);
  assert.notEqual(clipGain.connectedTo, calls.gains[3]); // not the duck node
  assertEvents(clipGain, [['cancel', null, 10], ['set', 1, 11], ['ramp', 1, 11.5]], 'clip gain');
  const buf = calls.buffers[2];
  assert.equal(buf.channels, 1);
  assert.equal(buf.length, 5);
  assert.equal(buf.sampleRate, RATE);
  assert.deepEqual(buf.copies, [{ index: 0, length: 5 }]);
});

test('sfx 3: play from position 1.2 starts inside the clip', () => {
  const { engine, calls, setTime } = setup();
  engine.setSfx([sfxClip()]);
  engine.seek(1.2);
  setTime(20);
  engine.play();
  const sfxSource = calls.sources[2];
  assert.equal(sfxSource.starts.length, 1);
  close(sfxSource.starts[0][0], 20, 'start when');
  close(sfxSource.starts[0][1], 0.2, 'start offset');
  assertEvents(calls.gains[6], [['cancel', null, 20], ['set', 1, 20], ['ramp', 1, 20.3]], 'clip gain');
});

test('sfx 4: seek while playing stops the old effect source before starting the new one', () => {
  const { engine, calls } = setup();
  engine.setSfx([sfxClip()]);
  engine.play();
  const first = calls.sources[2];
  engine.seek(1.2);
  assert.equal(first.stops, 1);
  assert.ok(first.disconnects >= 1, 'first source disconnected');
  assert.equal(calls.sources.length, 6);
  const next = calls.sources[5];
  close(next.starts[0][0], 0, 'new start when');
  close(next.starts[0][1], 0.2, 'new start offset');
  const seq = calls.seq;
  assert.ok(seq.indexOf(`stop#${first.id}`) < seq.indexOf(`start#${next.id}`), `stop before start in ${seq}`);
});

test('sfx 5: pause stops and disconnects effects, play restarts at the paused position', () => {
  const { engine, calls, setTime } = setup();
  engine.setSfx([sfxClip()]);
  engine.play();
  setTime(1.2);
  engine.pause();
  const first = calls.sources[2];
  const firstGain = calls.gains[6];
  assert.equal(first.stops, 1);
  assert.ok(first.disconnects >= 1);
  assert.ok(firstGain.disconnects >= 1);
  setTime(2);
  engine.play();
  const next = calls.sources[calls.sources.length - 1];
  close(next.starts[0][0], 2, 'restart when');
  close(next.starts[0][1], 0.2, 'restart offset (paused position 1.2)');
});

test('sfx 6: wrong-rate and empty clips are rejected, cap is 16', () => {
  const { engine } = setup();
  const accepted = engine.setSfx([
    sfxClip(),
    sfxClip({ id: 'bad-rate', rate: 999 }),
    sfxClip({ id: 'no-channels', channels: [] }),
    sfxClip({ id: 'empty', channels: [new Float32Array(0)] }),
  ]);
  assert.equal(accepted, 1);
  const many = Array.from({ length: 17 }, (_, i) => sfxClip({ id: `m${i}`, channels: [new Float32Array(5)] }));
  assert.equal(engine.setSfx(many), 16);
});

test('sfx 7: fades produce cancel, set then ramps in exact order', () => {
  const { engine, calls, setTime } = setup();
  engine.setSfx([sfxClip({ channels: [new Float32Array(10)], offsetSec: 0, fadeInSec: 0.4, fadeOutSec: 0.3 })]);
  setTime(10);
  engine.play();
  assert.deepEqual(calls.sources[2].starts, [[10, 0]]);
  assertEvents(calls.gains[6], [
    ['cancel', null, 10], ['set', 0, 10], ['ramp', 1, 10.4], ['ramp', 1, 10.7], ['ramp', 0, 11],
  ], 'fade gain');
});

test('sfx 8: looping clip sets loop, loopStart 0 and loopEnd to the clip seconds', () => {
  const { engine, calls } = setup({ voiceLen: 12, musicLen: 8 });
  engine.setSfx([sfxClip({ channels: [new Float32Array(3)], offsetSec: 0.5, loop: true })]);
  engine.play();
  const source = calls.sources[2];
  assert.equal(source.loop, true);
  assert.equal(source.loopStart, 0);
  close(source.loopEnd, 0.3, 'loopEnd');
  close(source.starts[0][0], 0.5, 'start when');
  close(source.starts[0][1], 0, 'start offset');
});

test('sfx 9: clearing stops effects, close disconnects the bus, setSfx after close is a no-op', () => {
  const { engine, calls } = setup();
  engine.setSfx([sfxClip()]);
  engine.play();
  const bus = calls.gains[5];
  const sfxSource = calls.sources[2];
  assert.equal(engine.setSfx([]), 0);
  assert.equal(sfxSource.stops, 1);
  assert.ok(sfxSource.disconnects >= 1);
  assert.equal(engine.setSfx(null), 0);
  const gainsBefore = calls.gains.length;
  engine.close();
  assert.ok(bus.disconnects >= 1, 'close disconnects the bus');
  assert.equal(calls.closed, 1);
  assert.equal(engine.setSfx([sfxClip()]), 0);
  assert.equal(calls.gains.length, gainsBefore, 'no nodes after close');
});

test('sfx 10: music and duck nodes receive identical calls with and without effects', () => {
  const duck = { frames: new Float32Array(1000).fill(0.5), frameSize: 10 };
  const run = (withSfx) => {
    const { engine, calls, setTime } = setup({ params: { duck: true }, extra: { duck } });
    if (withSfx) engine.setSfx([sfxClip({ offsetSec: 0.5 })]);
    engine.play();
    setTime(2);
    engine.seek(3);
    engine.pause();
    const ser = (node) => node.gain.events.map((e) => (e.type === 'curve'
      ? { type: 'curve', len: e.curve.length, first: e.curve[0], t: e.t, d: e.d }
      : { type: e.type, v: e.v ?? null, t: e.t }));
    const musicGain = calls.gains[1];
    const musicSources = calls.sources
      .filter((s) => s.connects.includes(musicGain))
      .map((s) => ({ starts: s.starts, stops: s.stops, loop: s.loop, loopStart: s.loopStart, loopEnd: s.loopEnd }));
    return {
      voice: ser(calls.gains[0]), musicGain: ser(musicGain), fade: ser(calls.gains[2]), duck: ser(calls.gains[3]), musicSources,
    };
  };
  assert.deepEqual(run(true), run(false));
});

test('sfx 11: a clip duckEnv curves the effects bus gain, and removing it restores unity', () => {
  const { engine, calls } = setup();
  const frames = new Float32Array([0.25, 0.5, 1]);
  engine.setSfx([sfxClip({ duckEnv: { frames, frameSize: RATE } })]);
  engine.play();
  const bus = calls.gains[5];
  const curveEvents = bus.gain.events.filter((e) => e.type === 'curve');
  assert.equal(curveEvents.length, 1, 'the bus gain must receive exactly one duck curve');
  assert.deepEqual(Array.from(curveEvents[0].curve), [0.25, 0.5, 1]);
  assert.equal(curveEvents[0].d, 2);
  engine.setSfx([sfxClip()]);
  assert.ok(
    bus.gain.events.some((e) => e.type === 'set' && e.v === 1),
    'removing the envelope must reset the bus gain to unity',
  );
});
