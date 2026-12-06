import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMix, encodeStereoWav } from '../src/mixExport.js';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

test('renderMix voice only: left and right equal the voice times the default voice gain', () => {
  const voice = new Float32Array([0.5, -0.5, 0.25, 0]);
  const { left, right, rate } = renderMix({ voice, music: null, rate: 1000, params: {} });
  assert.equal(rate, 1000);
  assert.equal(left.length, 4);
  assert.equal(right.length, 4);
  for (let i = 0; i < 4; i += 1) {
    assert.ok(near(left[i], voice[i]), `left[${i}]=${left[i]} want ${voice[i]}`);
    assert.ok(near(right[i], voice[i]), `right[${i}]=${right[i]} want ${voice[i]}`);
  }
});

test('renderMix rejects an empty voice with the exact message', () => {
  assert.throws(() => renderMix({ voice: new Float32Array(0), music: null, rate: 1000, params: {} }), {
    message: 'No voice audio.',
  });
});

test('renderMix rejects a voice longer than the cap with the exact message', () => {
  const voice = new Float32Array(601);
  assert.throws(() => renderMix({ voice, music: null, rate: 1, params: {} }), {
    message: 'Voice is too long for the Mixer (601 s, maximum 600 s). Choose a single chunk.',
  });
});

test('encodeStereoWav writes a 44-byte header and interleaved 16-bit samples', () => {
  const left = new Float32Array([0.25, -1, 2, 0]);
  const right = new Float32Array([0.25, -1, 2, 0]);
  const wav = encodeStereoWav(left, right, 44100);
  assert.equal(wav.length, 44 + 4 * 4);
  const tag = (o, s) => String.fromCharCode(...wav.slice(o, o + 4));
  assert.equal(tag(0, 'RIFF'), 'RIFF');
  assert.equal(tag(8, 'WAVE'), 'WAVE');
  const view = new DataView(wav.buffer);
  assert.equal(view.getUint16(22, true), 2, 'channels');
  assert.equal(view.getUint32(24, true), 44100, 'rate');
  const readLeft = (i) => view.getInt16(44 + i * 4, true);
  const readRight = (i) => view.getInt16(44 + i * 4 + 2, true);
  assert.equal(readLeft(0), 8192, 'left[0]');
  assert.equal(readLeft(1), -32767, 'left[1]');
  assert.equal(readLeft(2), 32767, 'left[2] clamps 2 to 1');
  assert.equal(readLeft(3), 0, 'left[3]');
  assert.equal(readRight(0), 8192, 'right[0]');
  assert.equal(readRight(1), -32767, 'right[1]');
  assert.equal(readRight(2), 32767, 'right[2]');
  assert.equal(readRight(3), 0, 'right[3]');
});

test('encodeStereoWav throws when the channels differ in length', () => {
  const left = new Float32Array([0.1, 0.2]);
  const right = new Float32Array([0.1]);
  assert.throws(() => encodeStereoWav(left, right, 44100), {
    message: 'Left and right channels differ in length.',
  });
});