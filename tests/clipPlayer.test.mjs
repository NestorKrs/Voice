import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { createClipPlayer } from '../src/clipPlayer.js';

function makeContext() {
  return {
    currentTime: 0,
    state: 'running',
    destination: { name: 'destination' },
    outputLatency: 0,
    buffers: [],
    sources: [],
    gains: [],
    resumed: 0,
    closed: 0,
    createGain() {
      const gain = { gain: { value: 1 }, connects: [], connect(node) { this.connects.push(node); } };
      this.gains.push(gain);
      return gain;
    },
    createBuffer(channels, length, sampleRate) {
      const buffer = {
        channels, length, sampleRate, copies: [],
        copyToChannel(array, channel) {
          this.copies.push({ array, channel });
        },
      };
      this.buffers.push(buffer);
      return buffer;
    },
    createBufferSource() {
      const source = {
        buffer: null,
        onended: null,
        playbackRate: { value: 1 },
        connects: [],
        starts: [],
        stops: 0,
        connect(node) {
          this.connects.push(node);
        },
        start(...args) {
          this.starts.push(args);
        },
        stop() {
          this.stops += 1;
        },
      };
      this.sources.push(source);
      return source;
    },
    resume() {
      this.resumed += 1;
      return Promise.resolve();
    },
    close() {
      this.closed += 1;
      return Promise.resolve();
    },
  };
}

function harness() {
  const ctx = makeContext();
  let created = 0;
  const player = createClipPlayer({
    createContext() {
      created += 1;
      return ctx;
    },
  });
  return { ctx, player, created: () => created };
}

function load(player, length, rate = 1000) {
  const samples = new Float32Array(length);
  player.load(samples, rate);
  return samples;
}

test('context is created lazily on the first load only', () => {
  const { player, ctx, created } = harness();
  assert.equal(created(), 0);
  load(player, 100);
  load(player, 200);
  assert.equal(created(), 1);
  assert.equal(ctx.buffers.length, 2);
});

test('load copies the same samples into channel 0 of one mono buffer', () => {
  const { player, ctx } = harness();
  const samples = load(player, 500, 8000);
  const buffer = ctx.buffers[0];
  assert.equal(buffer.channels, 1);
  assert.equal(buffer.length, 500);
  assert.equal(buffer.sampleRate, 8000);
  assert.equal(buffer.copies.length, 1);
  assert.strictEqual(buffer.copies[0].array, samples);
  assert.equal(buffer.copies[0].channel, 0);
  assert.deepEqual(player.getState(), { status: 'idle', position: 0, total: 500, rate: 8000, looping: false, rangeStart: null, rangeEnd: null });
});

test('play from zero starts with the whole buffer as its duration', () => {
  const { player, ctx } = harness();
  load(player, 2000, 1000);
  assert.equal(player.play(), true);
  const source = ctx.sources[0];
  assert.strictEqual(source.buffer, ctx.buffers[0]);
  assert.deepEqual(source.connects, [ctx.gains[1]]);
  assert.deepEqual(ctx.gains[1].connects, [ctx.gains[0]]);
  assert.deepEqual(ctx.gains[0].connects, [ctx.destination]);
  assert.deepEqual(source.starts[0], [0, 0, 2]);
  assert.equal(player.getState().status, 'playing');
});

test('position follows currentTime at the buffer rate', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  ctx.currentTime = 0.5;
  assert.equal(player.getPosition(), 500);
  assert.equal(player.getState().position, 500);
});

test('outputLatency is subtracted when finite and non-negative', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  ctx.outputLatency = 0.1;
  ctx.currentTime = 0.5;
  assert.equal(player.getPosition(), 400);
  ctx.outputLatency = -1;
  assert.equal(player.getPosition(), 500);
  ctx.outputLatency = Number.NaN;
  assert.equal(player.getPosition(), 500);
});

test('pause freezes the position and stops the source', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  ctx.currentTime = 0.25;
  player.pause();
  const source = ctx.sources[0];
  assert.equal(source.stops, 1);
  assert.equal(source.onended, null);
  assert.equal(player.getState().status, 'paused');
  assert.equal(player.getPosition(), 250);
  ctx.currentTime = 0.9;
  assert.equal(player.getPosition(), 250);
});

test('play after pause resumes from the paused offset', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  ctx.currentTime = 0.25;
  player.pause();
  player.play();
  assert.equal(ctx.sources.length, 2);
  assert.deepEqual(ctx.sources[1].starts[0], [0, 0.25, 0.75]);
});

test('seek while playing restarts at the new offset with the same end', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  ctx.currentTime = 0.1;
  player.seek(600);
  assert.equal(ctx.sources.length, 2);
  assert.deepEqual(ctx.sources[1].starts[0], [0, 0.6, 0.4]);
  assert.equal(ctx.sources[0].stops, 1);
  assert.equal(ctx.sources[0].onended, null);
  assert.equal(player.getState().status, 'playing');
});

test('seek while paused only moves the stored position', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  ctx.currentTime = 0.25;
  player.pause();
  player.seek(700);
  assert.equal(ctx.sources.length, 1);
  assert.equal(player.getState().status, 'paused');
  assert.equal(player.getPosition(), 700);
});

test('play clamps the range and returns false when the end is not after the start', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  assert.equal(player.play(-500, 5000), true);
  assert.deepEqual(ctx.sources[0].starts[0], [0, 0, 1]);
  assert.equal(player.play(800, 200), false);
  assert.equal(player.play(1000, 1000), false);
  assert.equal(ctx.sources.length, 1);
});

test('natural end goes idle at the end sample and calls onEnd once', () => {
  const { player, ctx } = harness();
  let ended = 0;
  player.setOnEnd(() => { ended += 1; });
  load(player, 1000);
  player.play(0, 400);
  const source = ctx.sources[0];
  ctx.currentTime = 0.2;
  source.onended();
  assert.deepEqual(player.getState(), { status: 'idle', position: 400, total: 1000, rate: 1000, looping: false, rangeStart: null, rangeEnd: null });
  assert.equal(ended, 1);
  assert.equal(source.stops, 0);
  source.onended();
  assert.equal(ended, 1);
});

test('a stale onended after a seek changes nothing and calls no callback', () => {
  const { player, ctx } = harness();
  let ended = 0;
  player.setOnEnd(() => { ended += 1; });
  load(player, 1000);
  player.play();
  const stale = ctx.sources[0].onended;
  player.seek(500);
  const before = player.getState();
  stale();
  assert.deepEqual(player.getState(), before);
  assert.equal(ended, 0);
});

test('the onended saved before a pause is ignored', () => {
  const { player, ctx } = harness();
  let ended = 0;
  player.setOnEnd(() => { ended += 1; });
  load(player, 1000);
  player.play();
  const stale = ctx.sources[0].onended;
  player.pause();
  stale();
  assert.equal(player.getState().status, 'paused');
  assert.equal(player.getPosition(), 0);
  assert.equal(ended, 0);
});

test('play at the end restarts from zero', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  const first = ctx.sources[0];
  ctx.currentTime = 1;
  first.onended();
  assert.equal(player.getPosition(), 1000);
  assert.equal(player.play(), true);
  assert.deepEqual(ctx.sources[1].starts[0], [0, 0, 1]);
});

test('a suspended context is resumed when play starts', () => {
  const { player, ctx } = harness();
  ctx.state = 'suspended';
  load(player, 1000);
  player.play();
  assert.equal(ctx.resumed, 1);
});

test('play before load or with no audio returns false without throwing', () => {
  const { player, ctx } = harness();
  assert.equal(player.play(), false);
  load(player, 0);
  assert.equal(player.play(), false);
  assert.equal(ctx.sources.length, 0);
  assert.equal(player.getState().status, 'idle');
});

test('load while playing stops the source and resets the position', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  ctx.currentTime = 0.3;
  load(player, 2000);
  assert.equal(ctx.sources[0].stops, 1);
  assert.equal(ctx.sources[0].onended, null);
  assert.deepEqual(player.getState(), { status: 'idle', position: 0, total: 2000, rate: 1000, looping: false, rangeStart: null, rangeEnd: null });
});

test('getPosition stays inside the played range', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play(200, 800);
  ctx.currentTime = -5;
  assert.equal(player.getPosition(), 200);
  ctx.currentTime = 10;
  assert.equal(player.getPosition(), 800);
});

test('close stops the source, closes the context and resets the state', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  ctx.currentTime = 0.1;
  player.close();
  assert.equal(ctx.sources[0].stops, 1);
  assert.equal(ctx.sources[0].onended, null);
  assert.equal(ctx.closed, 1);
  assert.deepEqual(player.getState(), { status: 'idle', position: 0, total: 0, rate: 0, looping: false, rangeStart: null, rangeEnd: null });
});

function makeLoopContext() {
  const ctx = makeContext();
  const createBufferSource = ctx.createBufferSource.bind(ctx);
  ctx.createBufferSource = () => {
    const source = createBufferSource();
    source.loop = false;
    source.loopStart = 0;
    source.loopEnd = 0;
    return source;
  };
  return ctx;
}

function loopHarness() {
  const ctx = makeLoopContext();
  const player = createClipPlayer({ createContext() { return ctx; } });
  return { ctx, player };
}

test('loop play sets loop points and starts with no duration argument', () => {
  const { ctx, player } = loopHarness();
  load(player, 5000, 1000);
  assert.equal(player.play(1000, 3000, { loop: true }), true);
  const source = ctx.sources[0];
  assert.equal(source.loop, true);
  assert.equal(source.loopStart, 1);
  assert.equal(source.loopEnd, 3);
  assert.deepEqual(source.starts[0], [0, 1]);
});

test('position wraps inside the loop range', () => {
  const { ctx, player } = loopHarness();
  load(player, 5000, 1000);
  player.play(1000, 3000, { loop: true });
  ctx.currentTime = 2.5;
  assert.equal(player.getPosition(), 1500);
  assert.equal(player.getState().position, 1500);
  ctx.currentTime = 2.1;
  assert.equal(player.getPosition(), 1100);
});

test('onended on a looping source does not end playback and a stale one is ignored', () => {
  const { ctx, player } = loopHarness();
  let ended = 0;
  player.setOnEnd(() => { ended += 1; });
  load(player, 5000);
  player.play(1000, 3000, { loop: true });
  ctx.currentTime = 0.5;
  const stale = ctx.sources[0].onended;
  stale();
  assert.equal(player.getState().status, 'playing');
  assert.equal(player.getPosition(), 1500);
  assert.equal(ended, 0);
  player.setLoop(false);
  stale();
  assert.equal(player.getState().status, 'playing');
  assert.equal(ended, 0);
});

test('setLoop(false) while playing a loop restarts with loop off and the same range', () => {
  const { ctx, player } = loopHarness();
  load(player, 5000);
  player.play(1000, 3000, { loop: true });
  ctx.currentTime = 0.5;
  player.setLoop(false);
  const source = ctx.sources[1];
  assert.equal(source.loop, false);
  assert.deepEqual(source.starts[0], [0, 1.5, 1.5]);
  assert.equal(player.getState().looping, false);
  ctx.currentTime = 2;
  assert.equal(player.getPosition(), 3000);
  source.onended();
  assert.equal(player.getState().status, 'idle');
  assert.equal(player.getPosition(), 3000);
});

test('setLoop(true) while playing a plain range restarts it as a loop', () => {
  const { ctx, player } = loopHarness();
  load(player, 5000);
  player.play(1000, 3000);
  ctx.currentTime = 0.5;
  player.setLoop(true);
  const source = ctx.sources[1];
  assert.equal(source.loop, true);
  assert.equal(source.loopStart, 1.5);
  assert.equal(source.loopEnd, 3);
  assert.deepEqual(source.starts[0], [0, 1.5]);
  assert.deepEqual(player.getState(), { status: 'playing', position: 1500, total: 5000, rate: 1000, looping: true, rangeStart: 1000, rangeEnd: 3000 });
});

test('pause freezes the loop position and play resumes the loop there', () => {
  const { ctx, player } = loopHarness();
  load(player, 5000);
  player.play(1000, 3000, { loop: true });
  ctx.currentTime = 0.5;
  player.pause();
  assert.equal(player.getState().status, 'paused');
  assert.equal(player.getPosition(), 1500);
  ctx.currentTime = 5;
  assert.equal(player.getPosition(), 1500);
  player.play();
  const source = ctx.sources[1];
  assert.equal(source.loop, true);
  assert.equal(source.loopStart, 1.5);
  assert.equal(source.loopEnd, 3);
  assert.deepEqual(source.starts[0], [0, 1.5]);
  assert.deepEqual(player.getState(), { status: 'playing', position: 1500, total: 5000, rate: 1000, looping: true, rangeStart: 1000, rangeEnd: 3000 });
});

test('seek inside the loop restarts there and seek outside cancels the loop', () => {
  const { ctx, player } = loopHarness();
  load(player, 5000);
  player.play(1000, 3000, { loop: true });
  player.seek(2500);
  const inside = ctx.sources[1];
  assert.equal(inside.loop, true);
  assert.equal(inside.loopStart, 2.5);
  assert.deepEqual(inside.starts[0], [0, 2.5]);
  assert.equal(player.getState().looping, true);
  assert.equal(player.getState().rangeStart, 1000);
  player.seek(4000);
  const outside = ctx.sources[2];
  assert.equal(outside.loop, false);
  assert.deepEqual(outside.starts[0], [0, 4, 1]);
  assert.equal(player.getState().looping, false);
  assert.equal(player.getState().rangeStart, null);
  assert.equal(player.getState().rangeEnd, null);
});

test('seek while paused inside the loop only moves the position', () => {
  const { ctx, player } = loopHarness();
  load(player, 5000);
  player.play(1000, 3000, { loop: true });
  player.pause();
  player.seek(2500);
  assert.equal(ctx.sources.length, 1);
  assert.equal(player.getState().status, 'paused');
  assert.equal(player.getPosition(), 2500);
  assert.equal(player.getState().looping, true);
  player.play();
  assert.equal(ctx.sources[1].loopStart, 2.5);
});

test('setLoop while paused stores the flag without creating a source', () => {
  const { ctx, player } = loopHarness();
  load(player, 5000);
  player.play(1000, 3000);
  player.pause();
  player.setLoop(true);
  assert.equal(ctx.sources.length, 1);
  assert.equal(player.getState().looping, true);
  assert.equal(player.getState().status, 'paused');
  player.play();
  assert.equal(ctx.sources[1].loop, true);
});

test('getState reports the loop range and load and close clear it', () => {
  const { player } = loopHarness();
  load(player, 5000);
  assert.deepEqual(player.getState(), { status: 'idle', position: 0, total: 5000, rate: 1000, looping: false, rangeStart: null, rangeEnd: null });
  player.play(1000, 3000, { loop: true });
  assert.deepEqual(player.getState(), { status: 'playing', position: 1000, total: 5000, rate: 1000, looping: true, rangeStart: 1000, rangeEnd: 3000 });
  load(player, 2000);
  assert.deepEqual(player.getState(), { status: 'idle', position: 0, total: 2000, rate: 1000, looping: false, rangeStart: null, rangeEnd: null });
  player.play(500, 1500, { loop: true });
  player.close();
  assert.deepEqual(player.getState(), { status: 'idle', position: 0, total: 0, rate: 0, looping: false, rangeStart: null, rangeEnd: null });
});

test('a plain range play keeps the legacy duration with no loop', () => {
  const { ctx, player } = loopHarness();
  load(player, 5000);
  player.play(1000, 3000);
  assert.equal(ctx.sources[0].loop, false);
  assert.deepEqual(ctx.sources[0].starts[0], [0, 1, 2]);
  assert.deepEqual(player.getState(), { status: 'playing', position: 1000, total: 5000, rate: 1000, looping: false, rangeStart: 1000, rangeEnd: 3000 });
});

test('load with a mono Float32Array creates a one-channel buffer as before', () => {
  const { player, ctx } = harness();
  const samples = new Float32Array(400);
  player.load(samples, 8000);
  const buffer = ctx.buffers[0];
  assert.equal(buffer.channels, 1);
  assert.equal(buffer.length, 400);
  assert.equal(buffer.sampleRate, 8000);
  assert.equal(buffer.copies.length, 1);
  assert.strictEqual(buffer.copies[0].array, samples);
  assert.equal(buffer.copies[0].channel, 0);
});

test('load with two channels calls createBuffer(2, length, rate) and copies each channel', () => {
  const { player, ctx } = harness();
  const left = new Float32Array(300);
  const right = new Float32Array(300);
  player.load([left, right], 44100);
  const buffer = ctx.buffers[0];
  assert.equal(buffer.channels, 2);
  assert.equal(buffer.length, 300);
  assert.equal(buffer.sampleRate, 44100);
  assert.equal(buffer.copies.length, 2);
  assert.strictEqual(buffer.copies[0].array, left);
  assert.equal(buffer.copies[0].channel, 0);
  assert.strictEqual(buffer.copies[1].array, right);
  assert.equal(buffer.copies[1].channel, 1);
});

test('load with three channels uses only the first two', () => {
  const { player, ctx } = harness();
  const a = new Float32Array(10);
  const b = new Float32Array(10);
  const c = new Float32Array(10);
  player.load([a, b, c], 1000);
  const buffer = ctx.buffers[0];
  assert.equal(buffer.channels, 2);
  assert.equal(buffer.copies.length, 2);
  assert.strictEqual(buffer.copies[0].array, a);
  assert.strictEqual(buffer.copies[1].array, b);
});

test('load with a one-channel array behaves like mono', () => {
  const { player, ctx } = harness();
  const only = new Float32Array(64);
  player.load([only], 1000);
  const buffer = ctx.buffers[0];
  assert.equal(buffer.channels, 1);
  assert.equal(buffer.length, 64);
  assert.equal(buffer.copies.length, 1);
  assert.strictEqual(buffer.copies[0].array, only);
  assert.equal(buffer.copies[0].channel, 0);
});

test('load with an empty array loads as empty and play returns false', () => {
  const { player, ctx } = harness();
  player.load([], 1000);
  assert.equal(player.getState().total, 0);
  assert.equal(player.play(), false);
  assert.equal(ctx.sources.length, 0);
});

test('getState().total equals the channel length for a multi-channel load', () => {
  const { player } = harness();
  player.load([new Float32Array(512), new Float32Array(512)], 48000);
  assert.equal(player.getState().total, 512);
});

test('load does not modify the input channels', () => {
  const { player } = harness();
  const left = new Float32Array([1, 2, 3, 4]);
  const right = new Float32Array([5, 6, 7, 8]);
  const leftCopy = left.slice();
  const rightCopy = right.slice();
  player.load([left, right], 1000);
  assert.deepEqual(Array.from(left), Array.from(leftCopy));
  assert.deepEqual(Array.from(right), Array.from(rightCopy));
});

test('setVolume clamps to 0..1 and sets the master gain', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.setVolume(0.5);
  assert.equal(ctx.gains[0].gain.value, 0.5);
  player.setVolume(5);
  assert.equal(ctx.gains[0].gain.value, 1);
  player.setVolume(-1);
  assert.equal(ctx.gains[0].gain.value, 0);
});

test('setRate changes the source playbackRate and the position speed', () => {
  const { player, ctx } = harness();
  load(player, 1000);
  player.play();
  player.setRate(2);
  assert.equal(ctx.sources[1].playbackRate.value, 2);
  ctx.currentTime = 0.25;
  assert.equal(player.getPosition(), 500);
});

test('setRate while playing restarts the source at the current position', () => {
  const { player, ctx } = harness();
  load(player, 2000);
  player.play();
  ctx.currentTime = 0.25;
  player.setRate(2);
  assert.equal(ctx.sources.length, 2);
  assert.deepEqual(ctx.sources[1].starts[0], [0, 0.25, 1.75]);
  assert.equal(ctx.sources[1].playbackRate.value, 2);
  assert.equal(player.getState().status, 'playing');
});

test('setRate while paused stores the speed without creating a source', () => {
  const { player } = harness();
  load(player, 1000);
  player.play();
  player.pause();
  player.setRate(1.5);
  assert.equal(player.getState().status, 'paused');
  player.play();
  assert.equal(player.getState().status, 'playing');
});

// Wrap the existing fake locally: decorate createGain so its AudioParam
// records automation. The shared makeContext above stays untouched.
function recordingContext() {
  const ctx = makeContext();
  const createGain = ctx.createGain.bind(ctx);
  ctx.createGain = () => {
    const gain = createGain();
    const events = [];
    gain.events = events;
    const param = gain.gain;
    param.cancelScheduledValues = (time) => { events.push({ op: 'cancel', time }); };
    param.setValueAtTime = (value, time) => {
      events.push({ op: 'set', value, time });
      param.value = value;
    };
    param.linearRampToValueAtTime = (value, time) => { events.push({ op: 'ramp', value, time }); };
    return gain;
  };
  return ctx;
}

function recordingHarness() {
  const ctx = recordingContext();
  const player = createClipPlayer({ createContext() { return ctx; } });
  return { ctx, player };
}

function fadeEvents(ctx) {
  return ctx.gains[1].events;
}

function assertEvents(actual, expected) {
  assert.equal(actual.length, expected.length, `event count ${actual.length} vs ${expected.length}`);
  for (let i = 0; i < expected.length; i += 1) {
    assert.equal(actual[i].op, expected[i].op, `event ${i} op`);
    if (expected[i].value !== undefined) {
      assert.ok(
        Math.abs(actual[i].value - expected[i].value) < 1e-6,
        `event ${i} value ${actual[i].value} vs ${expected[i].value}`,
      );
    }
    assert.ok(
      Math.abs(actual[i].time - expected[i].time) < 1e-6,
      `event ${i} time ${actual[i].time} vs ${expected[i].time}`,
    );
  }
}

test('no fades input leaves the fade gain at 1 with no ramps', () => {
  const { ctx, player } = recordingHarness();
  load(player, 1000);
  assert.equal(player.play(), true);
  assertEvents(fadeEvents(ctx), [
    { op: 'cancel', time: 0 },
    { op: 'set', value: 1, time: 0 },
  ]);
  ctx.currentTime = 0.3;
  player.setFades(null);
  assertEvents(fadeEvents(ctx), [
    { op: 'cancel', time: 0 },
    { op: 'set', value: 1, time: 0 },
    { op: 'cancel', time: 0.3 },
    { op: 'set', value: 1, time: 0.3 },
  ]);
});

test('one clip with a fade-in schedules a set then ramps at exact times at rate 1', () => {
  const { ctx, player } = recordingHarness();
  load(player, 1000);
  player.setFades({ segments: [{ start: 0, end: 1000 }], fades: [{ inN: 200, outN: 0 }] });
  assert.equal(player.play(0, 1000), true);
  assertEvents(fadeEvents(ctx), [
    { op: 'cancel', time: 0 },
    { op: 'set', value: 0, time: 0 },
    { op: 'ramp', value: 1, time: 0.2 },
    { op: 'ramp', value: 1, time: 1 },
  ]);
});

test('the same fade-in halves its times at rate 2 and doubles them at rate 0.5', () => {
  const input = { segments: [{ start: 0, end: 1000 }], fades: [{ inN: 200, outN: 0 }] };
  const fast = recordingHarness();
  load(fast.player, 1000);
  fast.player.setRate(2);
  fast.player.setFades(input);
  assert.equal(fast.player.play(0, 1000), true);
  assertEvents(fadeEvents(fast.ctx), [
    { op: 'cancel', time: 0 },
    { op: 'set', value: 0, time: 0 },
    { op: 'ramp', value: 1, time: 0.1 },
    { op: 'ramp', value: 1, time: 0.5 },
  ]);

  const slow = recordingHarness();
  load(slow.player, 1000);
  slow.player.setRate(0.5);
  slow.player.setFades(input);
  assert.equal(slow.player.play(0, 1000), true);
  assertEvents(fadeEvents(slow.ctx), [
    { op: 'cancel', time: 0 },
    { op: 'set', value: 0, time: 0 },
    { op: 'ramp', value: 1, time: 0.4 },
    { op: 'ramp', value: 1, time: 2 },
  ]);
});

test('play from the middle of a fade-in starts at the interpolated gain', () => {
  const { ctx, player } = recordingHarness();
  load(player, 1000);
  player.setFades({ segments: [{ start: 0, end: 1000 }], fades: [{ inN: 200, outN: 0 }] });
  assert.equal(player.play(50, 1000), true);
  assertEvents(fadeEvents(ctx), [
    { op: 'cancel', time: 0 },
    { op: 'set', value: 0.25, time: 0 },
    { op: 'ramp', value: 1, time: 0.15 },
    { op: 'ramp', value: 1, time: 0.95 },
  ]);
});

test('seek while playing re-schedules the fade from the new position', () => {
  const { ctx, player } = recordingHarness();
  load(player, 1000);
  player.setFades({ segments: [{ start: 0, end: 1000 }], fades: [{ inN: 200, outN: 0 }] });
  player.play(0, 1000);
  const events = fadeEvents(ctx);
  events.length = 0;
  ctx.currentTime = 0.1;
  player.seek(600);
  assertEvents(events, [
    { op: 'cancel', time: 0.1 },
    { op: 'set', value: 1, time: 0.1 },
    { op: 'cancel', time: 0.1 },
    { op: 'set', value: 1, time: 0.1 },
    { op: 'ramp', value: 1, time: 0.5 },
  ]);
});

test('setFades while playing cancels first and schedules from the current gain', () => {
  const { ctx, player } = recordingHarness();
  load(player, 1000);
  player.play(0, 1000);
  const events = fadeEvents(ctx);
  events.length = 0;
  ctx.currentTime = 0.1;
  player.setFades({ segments: [{ start: 0, end: 1000 }], fades: [{ inN: 200, outN: 0 }] });
  assertEvents(events, [
    { op: 'cancel', time: 0.1 },
    { op: 'set', value: 0.5, time: 0.1 },
    { op: 'ramp', value: 1, time: 0.2 },
    { op: 'ramp', value: 1, time: 1 },
  ]);
});

test('two adjacent clips step at the cut with a same-time setValueAtTime', () => {
  const { ctx, player } = recordingHarness();
  load(player, 1000);
  player.setFades({
    segments: [{ start: 0, end: 500 }, { start: 500, end: 1000 }],
    fades: [{ inN: 0, outN: 100 }, { inN: 100, outN: 0 }],
  });
  player.play(0, 1000);
  assertEvents(fadeEvents(ctx), [
    { op: 'cancel', time: 0 },
    { op: 'set', value: 1, time: 0 },
    { op: 'ramp', value: 1, time: 0.4 },
    { op: 'ramp', value: 0, time: 0.5 },
    { op: 'ramp', value: 1, time: 0.6 },
    { op: 'ramp', value: 1, time: 1 },
  ]);
});

test('a loop repeats fade passes at loop-length offsets and caps the repeats', () => {
  const capped = recordingHarness();
  load(capped.player, 30000);
  capped.player.setFades({ segments: [{ start: 0, end: 30000 }], fades: [{ inN: 100, outN: 0 }] });
  capped.player.play(0, 4000, { loop: true });
  const events = fadeEvents(capped.ctx);
  assert.equal(events.length, 1 + 3 + 30 * 3);
  assertEvents(events.slice(0, 4), [
    { op: 'cancel', time: 0 },
    { op: 'set', value: 0, time: 0 },
    { op: 'ramp', value: 1, time: 0.1 },
    { op: 'ramp', value: 1, time: 4 },
  ]);
  const starts = events.filter((event) => event.op === 'set').map((event) => event.time);
  assert.equal(starts.length, 31);
  assert.ok(Math.abs(starts[1] - 4) < 1e-6);
  assert.ok(Math.abs(starts[2] - 8) < 1e-6);
  assert.ok(Math.abs(starts[starts.length - 1] - 120) < 1e-6);

  const secondsCapped = recordingHarness();
  load(secondsCapped.player, 30000);
  secondsCapped.player.setFades({ segments: [{ start: 0, end: 30000 }], fades: [{ inN: 100, outN: 0 }] });
  secondsCapped.player.play(0, 20000, { loop: true });
  const longer = fadeEvents(secondsCapped.ctx);
  assert.equal(longer.length, 1 + 3 + 6 * 3);
  const longerStarts = longer.filter((event) => event.op === 'set').map((event) => event.time);
  assert.equal(longerStarts.length, 7);
  assert.ok(Math.abs(longerStarts[longerStarts.length - 1] - 120) < 1e-6);
});

test('pause cancels the fade automation and leaves gain at 1', () => {
  const { ctx, player } = recordingHarness();
  load(player, 1000);
  player.setFades({ segments: [{ start: 0, end: 1000 }], fades: [{ inN: 200, outN: 0 }] });
  player.play(0, 1000);
  const events = fadeEvents(ctx);
  events.length = 0;
  ctx.currentTime = 0.1;
  player.pause();
  assertEvents(events, [
    { op: 'cancel', time: 0.1 },
    { op: 'set', value: 1, time: 0.1 },
  ]);
  assert.equal(ctx.gains[1].gain.value, 1);
});

const fadeInput = (inN, outN) => ({ segments: [{ start: 0, end: 3000 }], fades: [{ inN, outN }] });
const setTimes = (events) => events.filter((event) => event.op === 'set').map((event) => event.time);

test('setFades mid-loop schedules the first repeat at the native wrap, not a full loop later', () => {
  const { ctx, player } = recordingHarness();
  load(player, 30000);
  player.play(0, 3000, { loop: true });
  ctx.currentTime = 1;
  const events = fadeEvents(ctx);
  events.length = 0;
  player.setFades(fadeInput(200, 0));
  const sets = setTimes(events);
  assert.ok(Math.abs(sets[1] - 3) < 1e-6);
  assert.ok(Math.abs(sets[2] - 6) < 1e-6);
});

test('the mid-loop repeat offsets halve at speed 2', () => {
  const { ctx, player } = recordingHarness();
  load(player, 30000);
  player.setRate(2);
  player.play(0, 3000, { loop: true });
  ctx.currentTime = 0.5;
  const events = fadeEvents(ctx);
  events.length = 0;
  player.setFades(fadeInput(200, 0));
  const sets = setTimes(events);
  assert.ok(Math.abs(sets[1] - 1.5) < 1e-6);
  assert.ok(Math.abs(sets[2] - 3) < 1e-6);
});

test('setFades at the loop start schedules the first repeat one loop later', () => {
  const { ctx, player } = recordingHarness();
  load(player, 30000);
  player.play(0, 3000, { loop: true });
  const events = fadeEvents(ctx);
  events.length = 0;
  player.setFades(fadeInput(200, 0));
  const sets = setTimes(events);
  assert.ok(Math.abs(sets[1] - 3) < 1e-6);
});

test('the loop fade refresh keeps one timer until pause, stop, close or loop-off', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const nativeSetTimeout = globalThis.setTimeout;
  const nativeClearTimeout = globalThis.clearTimeout;
  const timers = new Set();
  globalThis.setTimeout = (fn, delay, ...args) => {
    const id = nativeSetTimeout(fn, delay, ...args);
    if (delay === 60000) timers.add(id);
    return id;
  };
  globalThis.clearTimeout = (id) => {
    timers.delete(id);
    return nativeClearTimeout(id);
  };
  const cancels = (events) => events.filter((event) => event.op === 'cancel').length;
  try {
    const running = recordingHarness();
    load(running.player, 30000);
    running.player.setFades(fadeInput(200, 0));
    running.player.play(0, 3000, { loop: true });
    assert.equal(timers.size, 1);
    const events = fadeEvents(running.ctx);
    const before = cancels(events);
    mock.timers.tick(60000);
    assert.equal(cancels(events), before + 1);
    assert.equal(timers.size, 1);
    running.player.pause();
    assert.equal(timers.size, 0);
    const paused = cancels(events);
    mock.timers.tick(60000);
    assert.equal(cancels(events), paused);

    const stopped = recordingHarness();
    load(stopped.player, 30000);
    stopped.player.setFades(fadeInput(200, 0));
    stopped.player.play(0, 3000, { loop: true });
    assert.equal(timers.size, 1);
    stopped.player.pause();
    stopped.player.seek(0);
    assert.equal(timers.size, 0);
    const stoppedEvents = fadeEvents(stopped.ctx);
    const stoppedCount = cancels(stoppedEvents);
    mock.timers.tick(60000);
    assert.equal(cancels(stoppedEvents), stoppedCount);

    const closed = recordingHarness();
    load(closed.player, 30000);
    closed.player.setFades(fadeInput(200, 0));
    closed.player.play(0, 3000, { loop: true });
    assert.equal(timers.size, 1);
    closed.player.close();
    assert.equal(timers.size, 0);
    const closedEvents = fadeEvents(closed.ctx);
    const closedCount = cancels(closedEvents);
    mock.timers.tick(60000);
    assert.equal(cancels(closedEvents), closedCount);

    const toggled = recordingHarness();
    load(toggled.player, 30000);
    toggled.player.setFades(fadeInput(200, 0));
    toggled.player.play(0, 3000, { loop: true });
    assert.equal(timers.size, 1);
    toggled.player.setLoop(false);
    assert.equal(timers.size, 0);
    const toggledEvents = fadeEvents(toggled.ctx);
    const toggledCount = cancels(toggledEvents);
    mock.timers.tick(60000);
    assert.equal(cancels(toggledEvents), toggledCount);
  } finally {
    globalThis.setTimeout = nativeSetTimeout;
    globalThis.clearTimeout = nativeClearTimeout;
    mock.timers.reset();
  }
});

test('a 3 s loop with two fades keeps the event count under 400', () => {
  const { ctx, player } = recordingHarness();
  load(player, 30000);
  player.setFades(fadeInput(200, 200));
  player.play(0, 3000, { loop: true });
  const events = fadeEvents(ctx);
  assert.equal(events.length, 165);
  assert.ok(events.length < 400);
});

test('a non-loop play never arms the fade refresh timer', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const nativeSetTimeout = globalThis.setTimeout;
  const timers = [];
  globalThis.setTimeout = (fn, delay, ...args) => {
    const id = nativeSetTimeout(fn, delay, ...args);
    if (delay === 60000) timers.push(id);
    return id;
  };
  try {
    const { ctx, player } = recordingHarness();
    load(player, 30000);
    player.setFades(fadeInput(200, 0));
    player.play(0, 3000);
    assert.equal(timers.length, 0);
    assert.ok(fadeEvents(ctx).length > 0);
  } finally {
    globalThis.setTimeout = nativeSetTimeout;
    mock.timers.reset();
  }
});

test('a cut after a fade-out sets gain 1 for the next clip instead of ramping it up', () => {
  const { ctx, player } = recordingHarness();
  load(player, 800);
  player.setFades({
    segments: [{ start: 0, end: 400 }, { start: 400, end: 800 }],
    fades: [{ inN: 0, outN: 100 }, { inN: 0, outN: 0 }],
  });
  player.play(0, 800);
  const events = fadeEvents(ctx);
  assert.ok(events.some((event) => event.op === 'set'
    && Math.abs(event.time - 0.4) < 1e-6
    && Math.abs(event.value - 1) < 1e-6));
  let value = 1;
  for (const event of events) {
    if (event.op === 'set') value = event.value;
    else if (event.op === 'ramp') {
      if (event.time > 0.4 && event.time <= 0.8) {
        assert.ok(Math.abs(value - 1) < 1e-6, `ramp into clip B starts from ${value}`);
      }
      value = event.value;
    }
  }
});
