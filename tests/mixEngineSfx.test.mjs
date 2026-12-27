import test from 'node:test';
import assert from 'node:assert/strict';
import { createMixEngine } from '../src/mixEngine.js';

// The clip engine replaced setPlan/setSfx, so this file was retargeted to
// setClips/clips+traces. The behaviours are the same: no clips, one clip at
// the playhead, seek inside a clip, seek while playing, pause/play, wrong
// rates and empties, the 24-clip cap, fades, loops, clear/close, music
// parity with and without effects, and per-clip duck curves.

const RATE = 10;
const VOICE_LEN = 100; // 10 s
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
      const buf = { channels, length, sampleRate, copies: [], data: [] };
      buf.copyToChannel = (array, index) => { buf.copies.push({ index, length: array.length }); buf.data[index] = array.slice(0); };
      buf.getChannelData = (index) => buf.data[index] || new Float32Array(length);
      calls.buffers.push(buf);
      return buf;
    },
    createBufferSource() {
      calls.creations.push('source');
      const id = calls.sources.length;
      const src = {
        id, buffer: null, loop: false, loopStart: 0, loopEnd: 0, onended: null,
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
      return {
        kind: 'compressor', threshold: makeParam(), knee: makeParam(), ratio: makeParam(),
        attack: makeParam(), release: makeParam(), connectedTo: null, disconnects: 0,
        connect(target) { this.connectedTo = target; },
        disconnect() { this.disconnects += 1; this.connectedTo = null; },
      };
    },
  };
  return { ctx, calls, setTime(v) { currentTime = v; } };
}

const TRACKS = Array.from({ length: 6 }, (_, i) => ({ track: i + 1, volume: 1, mute: false }));

function musicItem(musicLen) {
  return {
    id: 'music', track: 1, offsetSec: 0, fullSec: musicLen / RATE,
    trimStartSec: 0, trimEndSec: musicLen / RATE, gain: 1,
    fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false,
    channels: [new Float32Array(musicLen)], rate: RATE,
  };
}

function sfxClip(over = {}) {
  return {
    id: 'sfx-1', track: 2, offsetSec: 1, fullSec: 5 / RATE,
    trimStartSec: 0, trimEndSec: 5 / RATE, gain: 1,
    fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false,
    channels: [new Float32Array(5)], rate: RATE, ...over,
  };
}

function setup({ voiceLen = VOICE_LEN, musicLen = MUSIC_LEN } = {}) {
  const fake = makeFakeContext();
  const engine = createMixEngine({ createContext: () => fake.ctx });
  engine.load({ voice: new Float32Array(voiceLen), rate: RATE });
  const music = musicItem(musicLen);
  engine.setClips([music], TRACKS);
  return {
    engine, ...fake, music,
    setEffects(clips) { engine.setClips([music, ...clips], TRACKS); },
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

test('sfx 1: music only adds the bus and no clip nodes', () => {
  const run = () => {
    const { engine, calls } = setup();
    engine.play();
    return calls;
  };
  const a = run();
  const b = run();
  assert.deepEqual(b.creations, [...a.creations]);
  assert.equal(a.gains.length, 4, 'voice, master, bus and the music clip gain');
  assert.equal(a.sources.length, 2, 'voice and music');
  const bus = a.gains[2];
  assert.equal(bus.connectedTo, a.gains[1], 'bus feeds the master');
  assert.equal(a.gains[3].connectedTo, bus, 'the music clip gain feeds the bus');
});

test('sfx 2: one clip at 1 s starts at 11 with a flat envelope on the bus', () => {
  const { engine, calls, setTime, setEffects } = setup();
  setEffects([sfxClip()]);
  setTime(10);
  engine.play();
  const clipSource = calls.sources[calls.sources.length - 1];
  assert.deepEqual(clipSource.starts, [[11, 0]]);
  const clipGain = clipSource.connects[0];
  assert.equal(clipGain.connectedTo, calls.gains[2], 'clip gain feeds the bus');
  assert.notEqual(clipGain.connectedTo, calls.gains[1], 'not the music/master path');
  assertEvents(clipGain, [['cancel', null, 10], ['set', 1, 11], ['ramp', 1, 11.5]], 'clip gain');
  assert.equal(calls.sources.length, 3, 'voice, music and one clip');
});

test('sfx 3: play from position 1.2 starts inside the clip at 0.2', () => {
  const { engine, calls, setTime, setEffects } = setup();
  setEffects([sfxClip()]);
  engine.seek(1.2);
  setTime(20);
  engine.play();
  const clipSource = calls.sources[calls.sources.length - 1];
  assert.equal(clipSource.starts.length, 1);
  close(clipSource.starts[0][0], 20, 'start when');
  close(clipSource.starts[0][1], 0.2, 'start offset');
  assertEvents(clipSource.connects[0], [['cancel', null, 20], ['set', 1, 20], ['ramp', 1, 20.3]], 'clip gain');
});

test('sfx 4: seek while playing stops the old effect source before starting the new one', () => {
  const { engine, calls, setEffects } = setup();
  setEffects([sfxClip()]);
  engine.play();
  const first = calls.sources.find((s) => s.buffer && s.buffer.length === 5);
  engine.seek(1.2);
  assert.equal(first.stops, 1);
  assert.ok(first.disconnects >= 1, 'first source disconnected');
  const next = calls.sources[calls.sources.length - 1];
  close(next.starts[0][0], 0, 'new start when');
  close(next.starts[0][1], 0.2, 'new start offset');
  const seq = calls.seq;
  assert.ok(seq.indexOf(`stop#${first.id}`) < seq.indexOf(`start#${next.id}`), `stop before start in ${seq}`);
});

test('sfx 5: pause stops and disconnects effects, play restarts at the paused position', () => {
  const { engine, calls, setTime, setEffects } = setup();
  setEffects([sfxClip()]);
  engine.play();
  setTime(1.2);
  engine.pause();
  const first = calls.sources.find((s) => s.buffer && s.buffer.length === 5);
  const firstGain = first.connects[0];
  assert.equal(first.stops, 1);
  assert.ok(first.disconnects >= 1);
  assert.ok(firstGain.disconnects >= 1);
  setTime(2);
  engine.play();
  const next = calls.sources[calls.sources.length - 1];
  close(next.starts[0][0], 2, 'restart when');
  close(next.starts[0][1], 0.2, 'restart offset (paused position 1.2)');
});

test('sfx 6: wrong-rate and empty clips are skipped and the cap is 24', () => {
  const first = setup();
  first.setEffects([
    sfxClip(),
    sfxClip({ id: 'bad-rate', rate: 999 }),
    sfxClip({ id: 'no-channels', channels: [] }),
    sfxClip({ id: 'empty', channels: [new Float32Array(0)] }),
  ]);
  first.engine.play();
  assert.equal(first.calls.sources.length, 3, 'voice, music and the one valid clip');

  const second = setup();
  const many = Array.from({ length: 24 }, (_, i) => sfxClip({
    id: `m${i}`, track: 2 + (i % 5), offsetSec: i * 0.1,
    fullSec: 0.05, trimEndSec: 0.05, channels: [new Float32Array(1)],
  }));
  second.setEffects(many);
  second.engine.play();
  assert.equal(second.calls.sources.length, 26, 'voice, music and 24 clips');
});

test('sfx 7: fades produce cancel, set then ramps in exact order', () => {
  const { engine, calls, setTime, setEffects } = setup();
  setEffects([sfxClip({ channels: [new Float32Array(10)], offsetSec: 0, fullSec: 1, trimEndSec: 1, fadeInSec: 0.4, fadeOutSec: 0.3 })]);
  setTime(10);
  engine.play();
  const clipSource = calls.sources[calls.sources.length - 1];
  assert.deepEqual(clipSource.starts, [[10, 0]]);
  assertEvents(clipSource.connects[0], [
    ['cancel', null, 10], ['set', 0, 10], ['ramp', 1, 10.4], ['ramp', 1, 10.7], ['ramp', 0, 11],
  ], 'fade gain');
});

test('sfx 8: looping clip sets loop, loopStart 0 and loopEnd to the clip seconds', () => {
  const { engine, calls, setEffects } = setup({ voiceLen: 12, musicLen: 8 });
  setEffects([sfxClip({ channels: [new Float32Array(3)], offsetSec: 0.5, fullSec: 0.3, trimEndSec: 0.3, loop: true })]);
  engine.play();
  const source = calls.sources[calls.sources.length - 1];
  assert.equal(source.loop, true);
  assert.equal(source.loopStart, 0);
  close(source.loopEnd, 0.3, 'loopEnd');
  close(source.starts[0][0], 0.5, 'start when');
  close(source.starts[0][1], 0, 'start offset');
});

test('sfx 9: clearing stops effects, close disconnects the bus, setClips after close is a no-op', () => {
  const { engine, calls, setEffects } = setup();
  setEffects([sfxClip()]);
  engine.play();
  const bus = calls.gains[2];
  const sfxSource = calls.sources.find((s) => s.buffer && s.buffer.length === 5);
  const musicSource = calls.sources.find((s) => s.buffer && s.buffer.length === 80);
  setEffects([]);
  assert.equal(sfxSource.stops, 1);
  assert.ok(sfxSource.disconnects >= 1);
  assert.equal(musicSource.stops, 0, 'an unchanged clip keeps playing');
  engine.setClips([setup().music], TRACKS);
  const gainsBefore = calls.gains.length;
  engine.close();
  assert.ok(bus.disconnects >= 1, 'close disconnects the bus');
  assert.equal(calls.closed, 1);
  engine.setClips([sfxClip()], TRACKS);
  assert.equal(calls.gains.length, gainsBefore, 'no nodes after close');
});

test('sfx 10: the music source and voice gain receive identical calls with and without effects', () => {
  const run = (withEffects) => {
    const { engine, calls, setTime, setEffects } = setup();
    if (withEffects) setEffects([sfxClip({ offsetSec: 0.5 })]);
    engine.play();
    setTime(2);
    engine.seek(3);
    engine.pause();
    const ser = (node) => node.gain.events.map((e) => ({ type: e.type, v: e.v ?? null, t: e.t }));
    const musicSource = calls.sources.find((s) => s.buffer === calls.buffers.find((b) => b.length === MUSIC_LEN));
    return {
      voice: ser(calls.gains[0]),
      musicSource: musicSource ? { starts: musicSource.starts, stops: musicSource.stops, loop: musicSource.loop } : null,
      bus: ser(calls.gains[2]),
    };
  };
  assert.deepEqual(run(false), run(true));
});

test('sfx 11: a clip duckEnv curves its own gain node, and removing it restores unity', () => {
  const { engine, calls, setEffects } = setup();
  const frames = new Float32Array(100).fill(0.5);
  frames[5] = 0.25;
  setEffects([sfxClip({ channels: [new Float32Array(90)], fullSec: 9, trimEndSec: 9, offsetSec: 0.5, duckEnv: { frames, frameSize: 1 } })]);
  engine.play();
  const clipSource = calls.sources[calls.sources.length - 1];
  const clipGain = clipSource.connects[0];
  const duck = calls.gains.filter((g) => g !== clipGain && g.connectedTo === calls.gains[2]).find((g) => g.gain.events.some((e) => e.type === 'curve'));
  assert.ok(duck, 'a per-clip duck node exists');
  const curveEvents = duck.gain.events.filter((e) => e.type === 'curve');
  assert.equal(curveEvents.length, 1, 'the clip duck node receives exactly one curve');
  assert.equal(curveEvents[0].curve[0], 0.25);
  assert.ok(curveEvents[0].curve.length > 1, 'the curve spans the clip');
  setEffects([sfxClip()]);
  const after = calls.sources[calls.sources.length - 1];
  const newClipGain = after.connects[0];
  assert.equal(newClipGain.connectedTo, calls.gains[2], 'without the envelope the clip gain feeds the bus');
  assert.equal(newClipGain.gain.events.filter((e) => e.type === 'curve').length, 0, 'no duck curve without the envelope');
});