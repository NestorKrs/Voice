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
  assert.ok(body.includes('buildClipItems()'), 'the clips are built from the committed clips');
  assert.ok(body.includes('buildClipTracks()'), 'the tracks are built for the clips');
  assert.ok(body.includes('items: buildClipItems()'), 'renderMix receives the items');
  assert.ok(body.includes('tracks: buildClipTracks()'), 'renderMix receives the tracks');
  assert.ok(body.includes('videoDuckEnv: params.videoDuck ? getVoiceDuckEnv() : null'), 'the export passes the video duck envelope');
  assert.equal(body.includes('sfxPreview'), false, 'export must never read the drag preview');
  assert.equal(body.includes('sfxFromPresent'), false, 'the old sfx list is gone');
});

test('the four download titles are gone', () => {
  assert.ok(panel.includes("'No voice audio to mix.'"));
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
  const tracks = [
    { track: 1, volume: 1, mute: false },
    { track: 2, volume: 1, mute: false }, { track: 3, volume: 1, mute: false },
    { track: 4, volume: 1, mute: false }, { track: 5, volume: 1, mute: false },
    { track: 6, volume: 1, mute: false },
  ];
  const music = { id: 'music', track: 1, offsetSec: 0, fullSec: 0.2, trimStartSec: 0, trimEndSec: 0.2, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: true, duck: false, channels: [new Float32Array([0.1, 0.1])], rate: 10 };
  const effect = { id: 'e1', track: 2, offsetSec: 0.2, fullSec: 0.5, trimStartSec: 0, trimEndSec: 0.5, gain: 0.5, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: false, channels: [new Float32Array([1, 1, 1, 1, 1])], rate: 10 };
  const { left, right } = renderMix({ voice: new Float32Array(10), items: [music, effect], tracks, rate: 10, params: {} });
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
  const tracks = [
    { track: 1, volume: 1, mute: false },
    { track: 2, volume: 1, mute: false }, { track: 3, volume: 1, mute: false },
    { track: 4, volume: 1, mute: false }, { track: 5, volume: 1, mute: false },
    { track: 6, volume: 1, mute: false },
  ];
  const music = { id: 'music', track: 1, offsetSec: 0, fullSec: 0.2, trimStartSec: 0, trimEndSec: 0.2, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: true, duck: false, channels: [new Float32Array([0.1, 0.1])], rate: 10 };
  const effect = { id: 'e1', track: 2, offsetSec: 0, fullSec: 0.5, trimStartSec: 0, trimEndSec: 0.5, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: true, duckEnv: { frames: new Float32Array([0.5]), frameSize: 1 }, channels: [new Float32Array([1, 1, 1, 1, 1])], rate: 10 };
  const { left, right } = renderMix({ voice: new Float32Array(10), items: [music, effect], tracks, rate: 10, params: {} });
  for (let i = 0; i < 10; i += 1) {
    const expected = i <= 4 ? 0.6 : 0.1;
    assert.ok(near(left[i], expected), 'left[' + i + ']=' + left[i] + ' want ' + expected);
    assert.ok(near(right[i], expected), 'right[' + i + ']=' + right[i] + ' want ' + expected);
  }
});
