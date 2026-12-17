import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mixDown } from '../src/mixCore.js';
import { renderMix } from '../src/mixExport.js';

const RATE = 100;
const silence = (n) => new Float32Array(n);
const tone = (n, value) => new Float32Array(n).fill(value);

test('mixDown adds the video at its offset and stops when it ends', () => {
  const result = mixDown({
    voice: silence(50),
    music: null,
    rate: RATE,
    options: { video: { channels: tone(25, 0.5), offsetSec: 0.1, loop: false, seconds: 0.25, gain: 1 } },
  });
  for (let i = 0; i < 10; i += 1) assert.equal(result.channels[0][i], 0, `before offset at ${i}`);
  for (let i = 10; i < 35; i += 1) assert.equal(result.channels[0][i], 0.5, `inside video at ${i}`);
  for (let i = 35; i < 50; i += 1) assert.equal(result.channels[0][i], 0, `after video at ${i}`);
  assert.equal(result.channels[1][20], 0.5);
});

test('mixDown loops the video at its offset', () => {
  const result = mixDown({
    voice: silence(50),
    music: null,
    rate: RATE,
    options: { video: { channels: tone(25, 0.5), offsetSec: 0, loop: true, seconds: 0.25, gain: 1 } },
  });
  for (let i = 0; i < 50; i += 1) assert.equal(result.channels[0][i], 0.5, `looped at ${i}`);
});

test('mixDown applies the video gain and does not duck the video', () => {
  const result = mixDown({
    voice: silence(50),
    music: { channels: [tone(50, 0.5)], sampleRate: RATE, seconds: 0.5 },
    rate: RATE,
    options: {
      duck: true,
      duckEnv: { frames: new Float32Array(50).fill(0.5), frameSize: 1 },
      video: { channels: tone(50, 0.5), offsetSec: 0, loop: false, seconds: 0.5, gain: 0.5 },
    },
  });
  for (let i = 0; i < 50; i += 1) assert.equal(result.channels[0][i], 0.5, `sample ${i}`);
});

test('mixDown ducks the video under the voice when videoDuck is on', () => {
  const video = { channels: tone(50, 0.5), offsetSec: 0, loop: false, seconds: 0.5, gain: 1 };
  const duckEnv = { frames: new Float32Array(50).fill(0.25), frameSize: 1 };
  const ducked = mixDown({ voice: silence(50), music: null, rate: RATE, options: { videoDuck: true, videoDuckEnv: duckEnv, video } });
  for (let i = 0; i < 50; i += 1) assert.equal(ducked.channels[0][i], 0.125, `ducked sample ${i}`);
  const plain = mixDown({ voice: silence(50), music: null, rate: RATE, options: { video } });
  for (let i = 0; i < 50; i += 1) assert.equal(plain.channels[0][i], 0.5, `plain sample ${i}`);
});

test('renderMix ducks the video in the export when videoDuck is on', () => {
  const duckEnv = { frames: new Float32Array(50).fill(0.25), frameSize: 1 };
  const out = renderMix({
    voice: silence(50),
    music: null,
    rate: RATE,
    params: { videoDuck: true },
    videoDuckEnv: duckEnv,
    video: { channels: tone(50, 0.5), offsetSec: 0, loop: false, seconds: 0.5, gain: 1 },
    totalSec: 0.5,
  });
  for (let i = 0; i < 50; i += 1) assert.equal(out.left[i], 0.125, `export ducked sample ${i}`);
});

test('renderMix includes the video in the exported mix', () => {
  const voice = silence(50);
  const video = tone(25, 0.5);
  const without = renderMix({ voice, music: null, rate: RATE, params: {} });
  const withVideo = renderMix({
    voice,
    music: null,
    rate: RATE,
    params: {},
    video: { channels: video, offsetSec: 0.1, loop: false, seconds: 0.25, gain: 1 },
  });
  for (let i = 0; i < 10; i += 1) assert.equal(withVideo.left[i], 0, `before offset at ${i}`);
  for (let i = 10; i < 35; i += 1) assert.equal(withVideo.left[i], 0.5, `inside video at ${i}`);
  for (let i = 35; i < 50; i += 1) assert.equal(withVideo.left[i], 0, `after video at ${i}`);
  assert.equal(without.left[20], 0);
});

test('choosing a new video drops the old decoded audio so a stale duck cannot survive', () => {
  const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
  const start = panel.indexOf('const applyVideoFile = (file) => {');
  const end = panel.indexOf('const handleVideoReject = (reason) => {');
  assert.ok(start >= 0 && end > start, 'applyVideoFile must be found');
  const fn = panel.slice(start, end);
  assert.ok(fn.includes('videoAudioRef.current = null;'), 'the old video PCM must be dropped');
  assert.ok(fn.includes('videoAudioVersionRef.current += 1;'), 'the old envelope cache must be invalidated');
});