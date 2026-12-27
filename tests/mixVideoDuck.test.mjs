import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resampleMono, combineDuck, alignDuckToMix } from '../src/mixDuck.js';
import { mixDown } from '../src/mixCore.js';
import { buildMixPlan } from '../src/mixPlan.js';
import { renderMix } from '../src/mixExport.js';

const RATE = 1000;
const FRAME = 10; // 10 ms at 1 kHz

// Video: silence 0-1.5 s, loud 1.5-2.0 s (2 s, 2000 samples at 1 kHz).
const video = new Float32Array(2000);
for (let i = 1500; i < 2000; i += 1) video[i] = 0.8;

test('combineDuck takes the element-wise minimum and the shorter length', () => {
  const a = { frames: new Float32Array([1, 0.5, 0.25, 1]), frameSize: 10 };
  const b = { frames: new Float32Array([0.8, 1, 0.1]), frameSize: 10 };
  const combined = combineDuck(a, b);
  assert.equal(combined.frames.length, 3);
  const expected = [0.8, 0.5, 0.1];
  for (let i = 0; i < expected.length; i += 1) {
    assert.ok(Math.abs(combined.frames[i] - expected[i]) < 1e-6, `frame ${i}: ${combined.frames[i]} !== ${expected[i]}`);
  }
  assert.equal(combined.frameSize, 10);
  assert.equal(combineDuck(a, null), a);
  assert.equal(combineDuck(null, b), b);
  assert.equal(combineDuck(null, null), null);
});

test('resampleMono downmixes to mono and resamples linearly', () => {
  const left = new Float32Array([0, 1, 0, 1]);
  const right = new Float32Array([0, 0, 1, 1]);
  const mono = resampleMono([left, right], 1000, 1000);
  assert.deepEqual(Array.from(mono), [0, 0.5, 0.5, 1]);
  const up = resampleMono([new Float32Array([0, 1])], 1000, 2000);
  assert.equal(up.length, 4);
  assert.ok(Math.abs(up[1] - 0.5) < 1e-6, 'the midpoint should be 0.5');
  assert.ok(Math.abs(up[2] - 1) < 1e-6, 'the second output sample should be 1');
  assert.equal(resampleMono([], 1000, 1000).length, 0);
  assert.equal(resampleMono([new Float32Array([1])], 0, 1000).length, 0);
});

test('alignDuckToMix places the video envelope at a positive offset and pads 1 after the video', () => {
  const aligned = alignDuckToMix([video], 1000, 0.25, 1000, 3000);
  assert.ok(aligned, 'a video with audio must produce an envelope');
  assert.equal(aligned.frameSize, FRAME);
  assert.equal(aligned.frames.length, 300); // 3 s mix
  assert.equal(aligned.frames[0], 1, 'before the video starts');
  assert.equal(aligned.frames[24], 1, 'the frame just before the video');
  assert.equal(aligned.frames[174], 1, 'video silence just before the loud part');
  assert.ok(aligned.frames[200] < 0.5, 'the loud video section must duck');
  assert.ok(aligned.frames[224] < 0.5, 'the last loud video frame must duck');
  assert.equal(aligned.frames[225], 1, 'after the video ends the duck must release');
  assert.equal(aligned.frames[299], 1, 'the mix tail is unducked');
});

test('alignDuckToMix handles a negative offset by dropping the pre-mix video part', () => {
  const aligned = alignDuckToMix([video], 1000, -0.25, 1000, 3000);
  assert.ok(aligned);
  assert.equal(aligned.frames.length, 300);
  assert.equal(aligned.frames[0], 1, 'the mix starts inside the silent part of the video');
  assert.equal(aligned.frames[124], 1, 'video silence before the loud part');
  assert.ok(aligned.frames[140] < 0.5, 'the loud part must duck after the offset');
  assert.ok(aligned.frames[174] < 0.5, 'the last loud frame at the video end must duck');
  assert.equal(aligned.frames[175], 1, 'after the video ends the duck must release');
});

test('buildMixPlan ducks when videoDuck is on and the envelope is present', () => {
  const env = { frames: new Float32Array([0.5, 0.5, 1]), frameSize: 10 };
  const plan = buildMixPlan({
    voiceLength: 300, musicLength: 300, rate: 1000,
    params: { duck: false, videoDuck: true }, duck: env,
  });
  assert.ok(plan.duck, 'video Duck must produce a duck curve');
  assert.equal(plan.duck.frames[0], 0.5);
  const off = buildMixPlan({
    voiceLength: 300, musicLength: 300, rate: 1000,
    params: { duck: false, videoDuck: false }, duck: env,
  });
  assert.equal(off.duck, null, 'no Duck means no curve');
});

test('mixDown uses the supplied envelope instead of recomputing the voice duck', () => {
  // Silent voice: a recomputed voice envelope would be 1, so 0.5 proves the
  // supplied envelope won.
  const voice = new Float32Array(100);
  const music = { channels: [new Float32Array(100).fill(1)] };
  const env = { frames: new Float32Array(10).fill(0.5), frameSize: 10 };
  const out = mixDown({
    voice, music, rate: 1000,
    options: { voiceGain: 0, musicGain: 1, duck: false, duckEnv: env, limit: false },
  });
  assert.ok(Math.abs(out.channels[0][5] - 0.5) < 1e-6, `music gain ${out.channels[0][5]} should be the supplied 0.5`);
});

test('renderMix uses the supplied envelope for the music duck', () => {
  const env = { frames: new Float32Array(10).fill(0.5), frameSize: 10 };
  const music = { id: 'music', track: 1, offsetSec: 0, fullSec: 0.1, trimStartSec: 0, trimEndSec: 0.1, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: false, duck: true, channels: [new Float32Array(100).fill(1)], rate: 1000 };
  const tracks = [
    { track: 1, volume: 1, mute: false },
    { track: 2, volume: 1, mute: false }, { track: 3, volume: 1, mute: false },
    { track: 4, volume: 1, mute: false }, { track: 5, volume: 1, mute: false },
    { track: 6, volume: 1, mute: false },
  ];
  const out = renderMix({
    voice: new Float32Array(100),
    items: [music],
    tracks,
    rate: 1000,
    params: {},
    duckEnv: env,
    totalSec: 0.1,
  });
  assert.ok(Math.abs(out.left[5] - 0.5) < 1e-6, `export music gain ${out.left[5]} should be the supplied 0.5`);
});

test('the panel wires the combined duck into the plan/export and exposes the button', () => {
  const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
  const core = readFileSync(new URL('../src/mixCore.js', import.meta.url), 'utf8');
  const exp = readFileSync(new URL('../src/mixExport.js', import.meta.url), 'utf8');
  const plan = readFileSync(new URL('../src/mixPlan.js', import.meta.url), 'utf8');
  assert.ok(panel.includes("import { duckEnvelope, combineDuck, alignDuckToMix, resampleMono, gainAtSample } from './mixDuck.js';"), 'the panel must import the helpers');
  assert.ok(panel.includes('const duck = getCombinedDuckEnv();') || panel.includes('getCombinedDuckEnv()'), 'the panel must use the combined envelope');
  assert.ok(panel.includes('buildClipItems()'), 'the clips must be built with the duck envelope');
  assert.ok(panel.includes('videoAudioRef.current = { channels, sampleRate: decoded.sampleRate, seconds };'), 'the split must keep the PCM for the duck');
  assert.ok(panel.includes('videoAudioRef.current = null;'), 'remove must clear the PCM');
  assert.ok(panel.includes('videoDuck: !prev.videoDuck'), 'the button must toggle videoDuck');
  assert.ok(panel.includes('aria-pressed={params.videoDuck}'), 'the button must reflect the state');
  assert.ok(panel.includes('disabled={!videoAudioInfo || videoAudioRemoved}'), 'the button must be disabled only without audio');
  assert.ok(panel.includes('videoDuckEnv: params.videoDuck ? getVoiceDuckEnv() : null'), 'the export must pass the voice envelope for the video duck');
  assert.ok(panel.includes('buildClipItems(), buildClipTracks()') || panel.includes('items: buildClipItems()'), 'the export must render the clips');
  assert.ok(panel.includes('video: mixVideo'), 'the export must pass the video');
  assert.ok(panel.includes('totalSec'), 'the export must pass the voice/range length');
  assert.ok(core.includes('opts.clips'), 'mixDown must accept the clips bus');
  assert.ok(core.includes('duckEnv'), 'mixDown must accept the envelope for the legacy path');
  assert.ok(exp.includes('duckEnv'), 'the export must forward the envelope');
  assert.ok(plan.includes('(p.duck || p.videoDuck)'), 'the plan must duck for videoDuck');
  assert.ok(plan.includes('videoDuck: false'), 'the plan default must be false');
});