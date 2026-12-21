import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderMix } from '../src/mixExport.js';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const handler = () => {
  const start = panel.indexOf('const onDownloadMix =');
  assert.ok(start > -1, 'onDownloadMix exists');
  return panel.slice(start, panel.indexOf('const resetMusicTrim', start));
};

test('the save dialog still opens before the first await in the makeBytes callback', () => {
  const body = handler();
  assert.ok(body.indexOf('saveFile(') < body.indexOf('await '), 'saveFile must come before the first await');
  assert.ok(body.indexOf('ensureDuckEnv()') < body.indexOf('renderMix('));
});

test('renderMix receives sfx only through the conditional list built from committed sfxClips', () => {
  const body = handler();
  assert.ok(body.includes('for (const record of sfxClips)'));
  assert.ok(body.includes('buffer: entry.channels'));
  assert.ok(body.includes('params, sfx, sfxDuckEnv: fxDuckEnv, duckEnv, videoDuckEnv: params.videoDuck ? getVoiceDuckEnv() : null, video: mixVideo, totalSec: mixSec })'));
  assert.ok(body.includes('params, duckEnv, videoDuckEnv: params.videoDuck ? getVoiceDuckEnv() : null, video: mixVideo, totalSec: mixSec })'), 'the empty-list call includes duckEnv, the video duck envelope and the video');
  assert.equal(body.includes('sfxPreview'), false, 'export must never read the drag preview');
});

test('the four download titles are gone', () => {
  assert.ok(panel.includes("'No voice audio to mix.'"));
  assert.ok(panel.includes("'Load a music file first.'"));
  assert.ok(panel.includes("'Mixing...'"));
  assert.ok(!panel.includes("'Download the mix as WAV'"), 'old WAV title is gone');
  assert.ok(!panel.includes("'Download the mix as MP3'"), 'old MP3 title is gone');
  assert.ok(handler().includes('ok === null'));
});

test('the export handler makes no speech request', () => {
  const body = handler();
  assert.equal(body.includes('requestSpeech'), false);
  assert.equal(body.includes('speak('), false);
  assert.equal(body.includes('counter'), false);
});

// Pure fixture through the real renderMix (no existing test covers an sfx
// clip in renderMix; tests/mixerExportRender.test.mjs covers music only).
// Hand-derived: voice is ten zero samples at rate 10, music loops [0.1, 0.1]
// from 0 (0.1 on both channels at every index), one mono effect of five 1s
// at offset 0.2 s (= sample 2) with gain 0.5 adds 0.5 at indices 2..6.
// Peak 0.6 stays below the 0.99 limiter ceiling, so nothing is scaled.
test('renderMix with one effect: 0.1 outside, 0.6 at indices 2 to 6, on both channels', () => {
  const near = (a, b) => Math.abs(a - b) <= 1e-6;
  const { left, right } = renderMix({
    voice: new Float32Array(10),
    music: { channels: [new Float32Array([0.1, 0.1])] },
    rate: 10,
    params: { voiceGain: 1, musicGain: 1, loop: true, musicStartSec: 0, duck: false, fadeInSec: 0, fadeOutSec: 0 },
    sfx: [{
      buffer: new Float32Array([1, 1, 1, 1, 1]),
      offsetSec: 0.2,
      trimStartSec: 0,
      trimEndSec: 0.5,
      gain: 0.5,
      fadeInSec: 0,
      fadeOutSec: 0,
      loop: false,
    }],
  });
  assert.equal(left.length, 10);
  assert.equal(right.length, 10);
  for (let i = 0; i < 10; i += 1) {
    const expected = i >= 2 && i <= 6 ? 0.6 : 0.1;
    assert.ok(near(left[i], expected), 'left[' + i + ']=' + left[i] + ' want ' + expected);
    assert.ok(near(right[i], expected), 'right[' + i + ']=' + right[i] + ' want ' + expected);
    assert.equal(left[i], right[i]);
  }
});

// Hand-derived: the same fixture with a flat 0.5 duck envelope (one frame,
// frameSize 1) halves every effect contribution through the real renderMix:
// indices 0..4 are music 0.1 + effect 1 x 0.5 = 0.6, indices 5..9 stay 0.1.
test('renderMix with an SFX duck envelope halves the effect contribution', () => {
  const near = (a, b) => Math.abs(a - b) <= 1e-6;
  const { left, right } = renderMix({
    voice: new Float32Array(10),
    music: { channels: [new Float32Array([0.1, 0.1])] },
    rate: 10,
    params: { voiceGain: 1, musicGain: 1, loop: true, musicStartSec: 0, duck: false, fadeInSec: 0, fadeOutSec: 0 },
    sfx: [{
      buffer: new Float32Array([1, 1, 1, 1, 1]),
      offsetSec: 0,
      trimStartSec: 0,
      trimEndSec: 0.5,
      gain: 1,
      fadeInSec: 0,
      fadeOutSec: 0,
      loop: false,
    }],
    sfxDuckEnv: { frames: new Float32Array([0.5]), frameSize: 1 },
  });
  for (let i = 0; i < 10; i += 1) {
    const expected = i <= 4 ? 0.6 : 0.1;
    assert.ok(near(left[i], expected), 'left[' + i + ']=' + left[i] + ' want ' + expected);
    assert.ok(near(right[i], expected), 'right[' + i + ']=' + right[i] + ' want ' + expected);
  }
});
