import test from 'node:test';
import assert from 'node:assert/strict';
import { mixDown } from '../src/mixCore.js';
import { renderMix } from '../src/mixExport.js';

const RATE = 10;
const ERROR = 'Effects bus length does not match the voice.';

const filled = (value, n = 10) => new Float32Array(n).fill(value);

function closeAll(actual, expected, label) {
  assert.equal(actual.length, expected.length, `${label}: length`);
  actual.forEach((value, i) => {
    assert.ok(Math.abs(value - expected[i]) <= 1e-6, `${label} sample ${i}: expected ${expected[i]}, got ${value}`);
  });
}

test('export 1: sfx pair alone passes through at voiceGain 0 with no music', () => {
  const result = mixDown({
    voice: filled(0), music: null, rate: RATE,
    options: { voiceGain: 0, limit: false, sfx: { left: filled(0.2), right: filled(0.1) } },
  });
  closeAll(result.channels[0], filled(0.2), 'left');
  closeAll(result.channels[1], filled(0.1), 'right');
});

test('export 2: voice + looping music + sfx sum per sample; without sfx the sfx part is missing', () => {
  const sfxSide = filled(0);
  for (let i = 5; i < 10; i += 1) sfxSide[i] = 0.1;
  const base = {
    voice: filled(0.2), music: { channels: [filled(0.1, 2)] }, rate: RATE,
  };
  const withSfx = mixDown({
    ...base,
    options: { voiceGain: 1, musicStartSamples: 2, loop: true, limit: false, sfx: { left: sfxSide, right: sfxSide } },
  });
  const expected = [0.2, 0.2, 0.3, 0.3, 0.3, 0.4, 0.4, 0.4, 0.4, 0.4];
  closeAll(withSfx.channels[0], expected, 'with left');
  closeAll(withSfx.channels[1], expected, 'with right');

  const without = mixDown({
    ...base,
    options: { voiceGain: 1, musicStartSamples: 2, loop: true, limit: false },
  });
  closeAll(without.channels[0], [0.2, 0.2, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3], 'without left');
});

test('export 3: wrong-length pair throws the exact error; null and both-empty behave as absent', () => {
  const base = { voice: filled(0.2), music: null, rate: RATE };
  assert.throws(
    () => mixDown({ ...base, options: { sfx: { left: filled(0.1, 9), right: filled(0.1) } } }),
    { message: ERROR },
  );
  assert.throws(
    () => mixDown({ ...base, options: { sfx: { left: filled(0.1), right: filled(0.1, 11) } } }),
    { message: ERROR },
  );
  const absent = mixDown({ ...base, options: {} });
  assert.deepEqual(mixDown({ ...base, options: { sfx: null } }), absent);
  assert.deepEqual(
    mixDown({ ...base, options: { sfx: { left: new Float32Array(0), right: new Float32Array(0) } } }),
    absent,
  );
});

test('export 4: the limiter sees voice+music+sfx and scales the peak to 0.99', () => {
  const result = mixDown({
    voice: filled(0), music: null, rate: RATE,
    options: { sfx: { left: filled(1.5), right: filled(1.5) } },
  });
  const peak = Math.max(...result.channels[0], ...result.channels[1]);
  assert.ok(Math.abs(peak - 0.99) <= 1e-6, `output peak expected 0.99, got ${peak}`);
  assert.equal(result.scaled, true);
});

test('export 5: renderMix renders an sfx clip; empty and undefined items give the same output', () => {
  const voice = filled(0);
  const clip = { id: 'e', track: 2, offsetSec: 0.2, fullSec: 0.5, trimStartSec: 0, trimEndSec: 0.5, gain: 0.5, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false, channels: [new Float32Array([1, 1, 1, 1, 1])], rate: RATE };
  const tracks = [{ track: 1, volume: 1, mute: false }, { track: 2, volume: 1, mute: false }, { track: 3, volume: 1, mute: false }, { track: 4, volume: 1, mute: false }, { track: 5, volume: 1, mute: false }, { track: 6, volume: 1, mute: false }];
  const rendered = renderMix({ voice, items: [clip], tracks, rate: RATE, params: {} });
  const expected = [0, 0, 0.5, 0.5, 0.5, 0.5, 0.5, 0, 0, 0];
  closeAll(rendered.left, expected, 'rendered left');
  closeAll(rendered.right, expected, 'rendered right');
  assert.equal(rendered.rate, RATE);

  const empty = renderMix({ voice, items: [], tracks, rate: RATE, params: {} });
  assert.deepEqual(renderMix({ voice, items: undefined, tracks, rate: RATE, params: {} }), empty);
  assert.deepEqual(renderMix({ voice, items: null, tracks, rate: RATE, params: {} }), empty);
});

test('export 6: an effect running past the voice end is cut at the voice length', () => {
  const tracks = [{ track: 1, volume: 1, mute: false }, { track: 2, volume: 1, mute: false }, { track: 3, volume: 1, mute: false }, { track: 4, volume: 1, mute: false }, { track: 5, volume: 1, mute: false }, { track: 6, volume: 1, mute: false }];
  const rendered = renderMix({
    voice: filled(0),
    items: [{ id: 'e', track: 2, offsetSec: 0.8, fullSec: 0.5, trimStartSec: 0, trimEndSec: 0.5, gain: 0.7, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false, channels: [new Float32Array([1, 1, 1, 1, 1])], rate: RATE }],
    tracks, rate: RATE, params: {},
  });
  assert.equal(rendered.left.length, 10);
  closeAll(rendered.left, [0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.7], 'cut left');
  closeAll(rendered.right, [0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.7], 'cut right');
});
