// Duck diagnosis: does mixDown's ducking actually attenuate the music?
// Dev tool: no dependency, no network. Run: node tools/mixer-duck-diag.mjs
import { mixDown } from '../src/mixCore.js';
import { DEFAULT_PARAMS } from '../src/mixPlan.js';
import { duckEnvelope, gainAtSample, DEFAULT_DUCK } from '../src/mixDuck.js';

const RATE = 16000;
const LENGTH = 8; // seconds
const N = RATE * LENGTH;
const TAU = 2 * Math.PI;

// Same signals as the c3 block of tools/mixer-check.mjs.
const voice = new Float32Array(N);
for (let i = 0; i < N; i += 1) {
  const t = i / RATE;
  const active = (t >= 1 && t < 2) || (t >= 4 && t < 5);
  voice[i] = active ? 0.5 * Math.sin(TAU * 440 * t) : 0;
}
const music8 = new Float32Array(N);
for (let i = 0; i < N; i += 1) music8[i] = 0.4 * Math.sin(TAU * 220 * (i / RATE));
const mono = (ch) => ({ channels: [ch] });

// Option names and units exactly as src/mixCore.js reads them (samples, not seconds).
const baseOptions = { musicGain: DEFAULT_PARAMS.musicGain };
const on = mixDown({ voice, music: mono(music8), rate: RATE, options: { ...baseOptions, duck: true } });
const off = mixDown({ voice, music: mono(music8), rate: RATE, options: { ...baseOptions, duck: false } });
// Voice-only run: subtracting it from the mix leaves the music contribution exactly
// (mixDown is linear and the peak here stays under the limiter ceiling).
const voiceOnly = mixDown({ voice, music: null, rate: RATE, options: { ...baseOptions } });

const env = duckEnvelope(voice, RATE, {});

function rms(samples, fromSec, toSec) {
  const a = Math.max(0, Math.round(fromSec * RATE));
  const b = Math.min(samples.length, Math.round(toSec * RATE));
  let sum = 0;
  for (let i = a; i < b; i += 1) sum += samples[i] * samples[i];
  return b > a ? Math.sqrt(sum / (b - a)) : 0;
}

// Music-only RMS per window, isolated by subtracting the voice-only run.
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

console.log('windowStart voiceRms musicOnRms musicOffRms ratioOnOff envGainAtCentre');
for (let w = 0; w < LENGTH * 4; w += 1) {
  const start = w * 0.25;
  const end = start + 0.25;
  const centre = start + 0.125;
  const voiceRms = rms(voice, start, end);
  const onRms = musicRms(on, start, end);
  const offRms = musicRms(off, start, end);
  const ratio = offRms > 0 ? onRms / offRms : 1;
  const envGain = gainAtSample(env, Math.round(centre * RATE));
  console.log(`${start} ${voiceRms} ${onRms} ${offRms} ${ratio} ${envGain}`);
}

console.log(`DEFAULT_DUCK ${JSON.stringify(DEFAULT_DUCK)}`);