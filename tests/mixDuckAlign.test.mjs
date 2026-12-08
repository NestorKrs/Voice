import test from 'node:test';
import assert from 'node:assert/strict';
import { duckEnvelope, DUCK_FRAME_MS } from '../src/mixDuck.js';
import { mixDown } from '../src/mixCore.js';

// Batch 20261208-11 task 2: no duck cause was PROVEN (docs/mixer-duck-align-diagnosis.md),
// so no code changed. These tests pin the invariants from that diagnosis: they PASS on
// the current code and would FAIL only if a future change broke polarity/alignment.

const DUCK_LINEAR = Math.pow(10, -12 / 20); // 0.2511886..., DEFAULT_DUCK amountDb -12

test('invariant: ducked music is never louder than unducked, and is smaller inside the burst', () => {
  const rate = 1000;
  const n = 1000;
  const voice = new Float32Array(n);
  for (let i = 400; i < 600; i += 1) voice[i] = 0.8;
  const music = { channels: [new Float32Array(n).fill(0.3)] };
  const off = mixDown({ voice, music, rate, options: { voiceGain: 0, musicGain: 1, duck: false, limit: false } });
  const on = mixDown({ voice, music, rate, options: { voiceGain: 0, musicGain: 1, duck: true, limit: false } });
  let strictlySmaller = false;
  for (let i = 0; i < n; i += 1) {
    const d = Math.abs(on.channels[0][i]);
    const u = Math.abs(off.channels[0][i]);
    assert.ok(d <= u + 1e-6, `sample ${i}: ${d} > ${u}`);
    if (i >= 450 && i < 550 && d < u - 1e-6) strictlySmaller = true;
  }
  assert.ok(strictlySmaller);
  // Hand-derived: silence before the burst keeps gain 1, so 0.3 const stays 0.3.
  assert.ok(Math.abs(on.channels[0][50] - 0.3) < 1e-6);
  // Inside the burst at sample 500 the (interpolated) gain is the one-pole attack value
  // after the loud frames starting at frame 40: g_k = floor + (1-floor)*(1-a)^k,
  // a = 1-exp(-10/40), sample 500 interpolates frames 49 and 50 (k = 10 and 11).
  const aCoef = 1 - Math.exp(-10 / 40);
  const gAt = (k) => DUCK_LINEAR + (1 - DUCK_LINEAR) * Math.pow(1 - aCoef, k);
  const expected500 = 0.3 * (gAt(10) + gAt(11)) / 2;
  assert.ok(Math.abs(on.channels[0][500] - expected500) < 1e-6, `${on.channels[0][500]} vs ${expected500}`);
});

test('invariant: a twice-as-loud second burst does not raise the minimum gain', () => {
  const rate = 1000;
  const n = 6000;
  const voice = new Float32Array(n);
  for (let i = 1000; i < 2000; i += 1) voice[i] = 0.2;
  for (let i = 3500; i < 4500; i += 1) voice[i] = 0.4;
  const env = duckEnvelope(voice, rate);
  const frameAt = (t) => env.frames[Math.round((t * 1000) / DUCK_FRAME_MS)];
  let min1 = Infinity;
  let min2 = Infinity;
  for (let f = 100; f < 200; f += 1) min1 = Math.min(min1, env.frames[f]);
  for (let f = 350; f < 450; f += 1) min2 = Math.min(min2, env.frames[f]);
  assert.ok(min2 <= min1 + 1e-6, `${min2} > ${min1}`);
  assert.ok(Math.abs(min1 - DUCK_LINEAR) < 1e-6);
  assert.ok(Math.abs(min2 - DUCK_LINEAR) < 1e-6);
  for (const g of env.frames) {
    assert.ok(g >= 0 && g <= 1, `gain ${g} outside 0..1`);
  }
  assert.equal(frameAt(0), 1);
});

test('alignment: gain at 2.5 s inside a 2.0-3.0 s burst is below the silence before and after', () => {
  const rate = 1000;
  const n = 6000;
  const voice = new Float32Array(n);
  for (let i = 2000; i < 3000; i += 1) voice[i] = 0.8;
  const env = duckEnvelope(voice, rate);
  const gainAt = (t) => {
    const f = Math.min(env.frames.length - 1, Math.max(0, Math.round((t * 1000) / DUCK_FRAME_MS)));
    return env.frames[f];
  };
  assert.ok(gainAt(2.5) < gainAt(1.0));
  assert.ok(gainAt(2.5) < gainAt(5.0));
  assert.ok(gainAt(2.5) < 0.3);
  assert.equal(gainAt(1.0), 1);
});
