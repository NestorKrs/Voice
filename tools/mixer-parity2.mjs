// Parity re-check from the audible start: fade, duck and limiter.
// Dev tool: no dependency, no network. Run: node tools/mixer-parity2.mjs
import { mixDown } from '../src/mixCore.js';
import { buildMixPlan, fadeValueAt, scheduleAt, DEFAULT_PARAMS } from '../src/mixPlan.js';
import { duckEnvelope, gainAtSample } from '../src/mixDuck.js';

const RATE = 16000;
const LENGTH = 8;
const N = RATE * LENGTH;
const TAU = 2 * Math.PI;

// --- (a) fade parity: same signals as tools/mixer-parity.mjs ----------------
const fadeParams = {
  voiceGain: 1,
  musicGain: 0.5,
  musicStartSec: 0.5,
  loop: true,
  fadeInSec: 1,
  fadeOutSec: 1,
  duck: false,
};
const M3 = RATE * 3;
const music3 = new Float32Array(M3).fill(0.5);
const silent = new Float32Array(N);
const fadePlan = buildMixPlan({ voiceLength: N, musicLength: M3, rate: RATE, params: fadeParams, duck: null });
const fadeResult = mixDown({
  voice: silent,
  music: { channels: [music3] },
  rate: RATE,
  options: {
    voiceGain: fadeParams.voiceGain,
    musicGain: fadeParams.musicGain,
    musicStartSamples: Math.round(fadeParams.musicStartSec * RATE),
    loop: fadeParams.loop,
    fadeInSamples: Math.round(fadeParams.fadeInSec * RATE),
    fadeOutSamples: Math.round(fadeParams.fadeOutSec * RATE),
    duck: false,
  },
});

// Only times at or after the audible start (0.5 s), plus the listed extras.
const fadeTimes = [0.5, 0.6, 0.75, 0.9, 1.0, 1.4, 1.5, 4, 7, 7.5, 7.9];
let fadeMaxDiff = 0;
console.log('FADE time planGain exportGain diff');
for (const t of fadeTimes) {
  const i = Math.round(t * RATE);
  const planGain = fadeValueAt(fadePlan, t) * fadeParams.musicGain;
  const exportGain = fadeResult.channels[0][i] / 0.5;
  const diff = Math.abs(planGain - exportGain);
  fadeMaxDiff = Math.max(fadeMaxDiff, diff);
  console.log(`${t} ${planGain} ${exportGain} ${diff}`);
}
console.log(`FADE MAXDIFF ${fadeMaxDiff} -> ${fadeMaxDiff <= 0.02 ? 'PASS' : 'FAIL'}`);

// --- (b) duck parity: plan duck gain vs export duck gain --------------------
const voice = new Float32Array(N);
for (let i = 0; i < N; i += 1) {
  const t = i / RATE;
  const active = (t >= 1 && t < 2) || (t >= 4 && t < 5);
  voice[i] = active ? 0.5 * Math.sin(TAU * 440 * t) : 0;
}
const music8 = new Float32Array(N);
for (let i = 0; i < N; i += 1) music8[i] = 0.4 * Math.sin(TAU * 220 * (i / RATE));
const mono = (ch) => ({ channels: [ch] });
const duckOptions = { musicGain: DEFAULT_PARAMS.musicGain };
const duckOn = mixDown({ voice, music: mono(music8), rate: RATE, options: { ...duckOptions, duck: true } });
const duckOff = mixDown({ voice, music: mono(music8), rate: RATE, options: { ...duckOptions, duck: false } });
const voiceOnly = mixDown({ voice, music: null, rate: RATE, options: { ...duckOptions } });

const env = duckEnvelope(voice, RATE, {});
const duckPlan = buildMixPlan({ voiceLength: N, musicLength: N, rate: RATE, params: { ...fadeParams, duck: true }, duck: env });

function musicRms(run, fromSec, toSec) {
  const a = Math.max(0, Math.round(fromSec * RATE));
  const b = Math.min(N, Math.round(toSec * RATE));
  let sum = 0;
  for (let i = a; i < b; i += 1) {
    const m = run.channels[0][i] - voiceOnly.channels[0][i];
    sum += m * m;
  }
  return b > a ? Math.sqrt(sum / (b - a)) : 0;
}

let duckMaxDiff = 0;
let duckUnsure = false;
console.log('DUCK windowStart planGain exportGain diff');
for (let w = 0; w < LENGTH * 4; w += 1) {
  const start = w * 0.25;
  const end = start + 0.25;
  const centre = start + 0.125;
  const onRms = musicRms(duckOn, start, end);
  const offRms = musicRms(duckOff, start, end);
  const exportGain = offRms > 0 ? onRms / offRms : 1;
  const sched = scheduleAt(duckPlan, centre);
  if (!sched.duck) {
    console.log(`${start} UNSURE no plan duck curve at centre ${centre}`);
    duckUnsure = true;
    continue;
  }
  const planGain = sched.duck.curve[0];
  const diff = Math.abs(planGain - exportGain);
  duckMaxDiff = Math.max(duckMaxDiff, diff);
  console.log(`${start} ${planGain} ${exportGain} ${diff}`);
}
if (duckUnsure) {
  console.log('DUCK VERDICT UNSURE (plan API gave no duck gain at an arbitrary time)');
} else {
  console.log(`DUCK MAXDIFF ${duckMaxDiff} -> ${duckMaxDiff <= 0.1 ? 'PASS' : 'FAIL'}`);
}

// --- (c) limiter: preview peak vs export peak -------------------------------
const vConst = new Float32Array(N).fill(0.8);
const mConst = new Float32Array(N).fill(0.8);
const previewPeak = 0.8 * DEFAULT_PARAMS.voiceGain + 0.8 * DEFAULT_PARAMS.musicGain;
const exportRun = mixDown({
  voice: vConst,
  music: mono(mConst),
  rate: RATE,
  options: { voiceGain: DEFAULT_PARAMS.voiceGain, musicGain: DEFAULT_PARAMS.musicGain },
});
let exportOutPeak = 0;
for (let i = 0; i < N; i += 1) {
  exportOutPeak = Math.max(exportOutPeak, Math.abs(exportRun.channels[0][i]), Math.abs(exportRun.channels[1][i]));
}
console.log(`LIMITER previewPeak=${previewPeak} exportPeak=${exportRun.peak} exportOutPeak=${exportOutPeak} scaled=${exportRun.scaled}`);
console.log(`LIMITER previewExceeds1=${previewPeak > 1.0 ? 'INFO yes' : 'INFO no'}`);