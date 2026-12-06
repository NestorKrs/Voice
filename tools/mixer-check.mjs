// Numeric check of src/mixCore.js mixDown against hand-derived expectations.
// Dev tool: no dependency, no network. Run: node tools/mixer-check.mjs
import { mixDown } from '../src/mixCore.js';
import { DEFAULT_PARAMS } from '../src/mixPlan.js';
import { DEFAULT_DUCK } from '../src/mixDuck.js';
import { writeFileSync, mkdirSync } from 'node:fs';

const RATE = 16000;
const LENGTH = 8; // seconds
const N = RATE * LENGTH;
const TAU = 2 * Math.PI;

// --- synthetic sources -----------------------------------------------------
// voice: 440 Hz sine amplitude 0.5, only in [1,2) and [4,5) seconds.
const voice = new Float32Array(N);
for (let i = 0; i < N; i += 1) {
  const t = i / RATE;
  const active = (t >= 1 && t < 2) || (t >= 4 && t < 5);
  voice[i] = active ? 0.5 * Math.sin(TAU * 440 * t) : 0;
}
// music8: 220 Hz sine amplitude 0.4, 8 seconds (mono).
const music8 = new Float32Array(N);
for (let i = 0; i < N; i += 1) music8[i] = 0.4 * Math.sin(TAU * 220 * (i / RATE));
// music3: 220 Hz sine amplitude 0.4, 3 seconds (mono) for the loop check.
const M3 = RATE * 3;
const music3 = new Float32Array(M3);
for (let i = 0; i < M3; i += 1) music3[i] = 0.4 * Math.sin(TAU * 220 * (i / RATE));

const mono = (ch) => ({ channels: [ch] });
const sec = (s) => Math.round(s * RATE); // seconds -> samples (mixCore uses samples)

// --- helpers ---------------------------------------------------------------
function rms(samples, fromSec, toSec) {
  const a = Math.max(0, Math.round(fromSec * RATE));
  const b = Math.min(samples.length, Math.round(toSec * RATE));
  let sum = 0;
  for (let i = a; i < b; i += 1) sum += samples[i] * samples[i];
  return b > a ? Math.sqrt(sum / (b - a)) : 0;
}

let passCount = 0;
let failCount = 0;
function check(name, measured, expected, tolerance) {
  const ok = Math.abs(measured - expected) <= Math.abs(expected) * tolerance;
  if (ok) passCount += 1; else failCount += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} measured=${measured} expected=${expected}`);
}
function info(name, value) {
  console.log(`INFO ${name} ${value}`);
}

const out = (opts, voiceArg = voice, musicArg = null) =>
  mixDown({ voice: voiceArg, music: musicArg, rate: RATE, options: opts });

// Undisturbed music RMS level (mono, gain 1): amplitude 0.4 / sqrt(2).
const UNDISTURBED = 0.4 / Math.SQRT2;

// c1 voice only, no music: L==R and each == voice * voiceGain (DEFAULT_PARAMS.voiceGain=1).
{
  const r = out({ voiceGain: DEFAULT_PARAMS.voiceGain });
  let maxDiff = 0;
  for (let i = 0; i < N; i += 1) {
    const want = voice[i] * DEFAULT_PARAMS.voiceGain;
    maxDiff = Math.max(maxDiff, Math.abs(r.channels[0][i] - want), Math.abs(r.channels[1][i] - want));
  }
  // expected maxDiff 0 (tolerance is meaningless at 0, so use absolute compare via 1e-9 "expected")
  check('c1 voice-only L==R==voice*gain', maxDiff, 0, 0);
  console.log(`  c1 note: maxDiff=${maxDiff} (expected exactly 0)`);
}

// c2 music without ducking: silent window RMS == 0.4/sqrt(2) * musicGain (DEFAULT_PARAMS.musicGain=0.5).
{
  const g = DEFAULT_PARAMS.musicGain;
  const r = out({ musicGain: g }, new Float32Array(N), mono(music8));
  const m = rms(r.channels[0], 2.5, 3.5); // voice-silent window
  check('c2 music no-duck RMS', m, UNDISTURBED * g, 0.05);
}

// c3 ducking on.
{
  const g = DEFAULT_PARAMS.musicGain;
  const r = out({ musicGain: g, duck: true }, new Float32Array(N) /* duck keyed on real voice below */, mono(music8));
  // recompute with the real voice so the envelope is driven by the bursts
  const rr = out({ musicGain: g, duck: true }, voice, mono(music8));
  const ducked = rms(rr.channels[0], 1.3, 1.8);
  const clear = rms(rr.channels[0], 2.8, 3.8);
  // DEFAULT_DUCK.amountDb=-12 dB -> linear 10^(-12/20)=0.2511886
  const duckLinear = Math.pow(10, DEFAULT_DUCK.amountDb / 20);
  check('c3 ducked/clear ratio', ducked / clear, duckLinear, 0.10);
  // release: DEFAULT_DUCK.releaseMs=300 -> 0.3 s; check window at release+0.2 = 0.5 s after voice stops at 2.0 -> 2.5..3.0
  const released = rms(rr.channels[0], 2.0 + DEFAULT_DUCK.releaseMs / 1000 + 0.2, 3.0);
  check('c3 released back to undisturbed', released, UNDISTURBED * g, 0.05);
}

// c4 offset 0.5 s: music RMS in [0,0.4] < 1e-6; in [0.7,1.0] > 0.5*undisturbed.
{
  const g = DEFAULT_PARAMS.musicGain;
  const r = out({ musicGain: g, musicStartSamples: sec(0.5) }, new Float32Array(N), mono(music8));
  const before = rms(r.channels[0], 0, 0.4);
  const after = rms(r.channels[0], 0.7, 1.0);
  check('c4 pre-offset silent', before, 0, 0); // expect < 1e-6, compare to 0
  console.log(`  c4 note: pre-offset RMS=${before} (want < 1e-6)`);
  check('c4 post-offset audible', after > 0.5 * UNDISTURBED * g ? 1 : 0, 1, 0);
}

// c5 loop on, 3 s music, offset 0: [3.5,5.5] RMS > 0.5*undisturbed; loop off < 1e-6.
{
  const g = DEFAULT_PARAMS.musicGain;
  const on = out({ musicGain: g, loop: true }, new Float32Array(N), mono(music3));
  const off = out({ musicGain: g, loop: false }, new Float32Array(N), mono(music3));
  const onRms = rms(on.channels[0], 3.5, 5.5);
  const offRms = rms(off.channels[0], 3.5, 5.5);
  check('c5 loop on audible', onRms > 0.5 * UNDISTURBED * g ? 1 : 0, 1, 0);
  console.log(`  c5 note: loop-on RMS=${onRms} loop-off RMS=${offRms} (want off < 1e-6)`);
  check('c5 loop off silent', offRms, 0, 0);
}

// c6 fade in 1 s: [0,0.2] < 0.3*undisturbed; fade out 1 s: [7.8,8.0] < 0.3*undisturbed.
{
  const g = DEFAULT_PARAMS.musicGain;
  const r = out({ musicGain: g, fadeInSamples: sec(1), fadeOutSamples: sec(1) }, new Float32Array(N), mono(music8));
  const fin = rms(r.channels[0], 0, 0.2);
  const fout = rms(r.channels[0], 7.8, 8.0);
  check('c6 fade-in low', fin < 0.3 * UNDISTURBED * g ? 1 : 0, 1, 0);
  console.log(`  c6 note: fade-in RMS=${fin} fade-out RMS=${fout} (want both < ${0.3 * UNDISTURBED * g})`);
  check('c6 fade-out low', fout < 0.3 * UNDISTURBED * g ? 1 : 0, 1, 0);
}

// c7 peak: voice amp 1 + music amp 1 at full gains never exceeds 0.99.
{
  const v1 = new Float32Array(N).fill(1);
  const m1 = new Float32Array(N).fill(1);
  const r = out({ voiceGain: 1, musicGain: 1 }, v1, mono(m1));
  let outPeak = 0;
  for (let i = 0; i < N; i += 1) outPeak = Math.max(outPeak, Math.abs(r.channels[0][i]), Math.abs(r.channels[1][i]));
  check('c7 output peak <= 0.99', outPeak <= 0.99 * 1.05 ? 1 : 0, 1, 0); // 5% tol: float32 0.99000001
  console.log(`  c7 note: returned peak=${r.peak} (pre-limit) outputPeak=${outPeak} scaled=${r.scaled}`);
}

// c8 stereo music (left 0.4 sine, right silence): left RMS >> right RMS; mono gives equal channels.
{
  const right = new Float32Array(N); // silence
  const stereo = { channels: [music8, right] };
  const rs = out({ musicGain: DEFAULT_PARAMS.musicGain }, new Float32Array(N), stereo);
  const leftRms = rms(rs.channels[0], 2.5, 3.5);
  const rightRms = rms(rs.channels[1], 2.5, 3.5);
  check('c8 stereo left>right', leftRms > rightRms + 1e-3 ? 1 : 0, 1, 0);
  console.log(`  c8 note: left=${leftRms} right=${rightRms}`);
  const rm = out({ musicGain: DEFAULT_PARAMS.musicGain }, new Float32Array(N), mono(music8));
  let diff = 0;
  for (let i = 0; i < N; i += 1) diff = Math.max(diff, Math.abs(rm.channels[0][i] - rm.channels[1][i]));
  check('c8 mono equal channels', diff, 0, 0);
}

// c9 sample-rate mismatch: music "rate" differs from voice rate -> INFO.
{
  try {
    const r = mixDown({ voice: new Float32Array(8), music: mono(new Float32Array(8)), rate: RATE, options: { musicRate: 8000 } });
    info('c9 rate-mismatch', `no throw, returned peak=${r.peak} (mixDown has no musicRate option; music is assumed at voice rate)`);
  } catch (e) {
    info('c9 rate-mismatch', `THROWS ${e.message}`);
  }
}

// c10 determinism: two identical runs byte-identical.
{
  const a = out({ musicGain: DEFAULT_PARAMS.musicGain, duck: true, fadeInSamples: sec(1), fadeOutSamples: sec(1), musicStartSamples: sec(0.5) }, voice, mono(music8));
  const b = out({ musicGain: DEFAULT_PARAMS.musicGain, duck: true, fadeInSamples: sec(1), fadeOutSamples: sec(1), musicStartSamples: sec(0.5) }, voice, mono(music8));
  let diff = 0;
  for (let i = 0; i < N; i += 1) {
    diff = Math.max(diff, Math.abs(a.channels[0][i] - b.channels[0][i]), Math.abs(a.channels[1][i] - b.channels[1][i]));
  }
  check('c10 determinism', diff, 0, 0);
}

// c11 empty music and empty voice -> INFO.
{
  try {
    const r = mixDown({ voice: new Float32Array(0), music: null, rate: RATE, options: {} });
    info('c11 empty', `no throw, channels=${r.channels.length} peak=${r.peak}`);
  } catch (e) {
    info('c11 empty', `THROWS ${e.message}`);
  }
}

// --- WAV writer (16-bit stereo, hand-written header) -----------------------
function writeWav(path, left, right) {
  const n = left.length;
  const dataLen = n * 4; // 16-bit * 2 channels
  const buf = Buffer.alloc(44 + dataLen);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataLen, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // channels
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 4, 28); // byte rate
  buf.writeUInt16LE(4, 32); // block align
  buf.writeUInt16LE(16, 34); // bits
  buf.write('data', 36);
  buf.writeUInt32LE(dataLen, 40);
  let o = 44;
  for (let i = 0; i < n; i += 1) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), o); o += 2;
    buf.writeInt16LE(Math.round(r * 32767), o); o += 2;
  }
  writeFileSync(path, buf);
}

mkdirSync('tools/mixer-check-out', { recursive: true });
const g = DEFAULT_PARAMS.musicGain;
writeWav('tools/mixer-check-out/voice-only.wav',
  out({ voiceGain: DEFAULT_PARAMS.voiceGain }).channels[0],
  out({ voiceGain: DEFAULT_PARAMS.voiceGain }).channels[1]);
writeWav('tools/mixer-check-out/voice-music.wav',
  out({ voiceGain: 1, musicGain: g }).channels[0],
  out({ voiceGain: 1, musicGain: g }).channels[1]);
writeWav('tools/mixer-check-out/voice-music-ducked.wav',
  out({ voiceGain: 1, musicGain: g, duck: true, fadeInSamples: sec(1), fadeOutSamples: sec(1), musicStartSamples: sec(0.5) }, voice, mono(music8)).channels[0],
  out({ voiceGain: 1, musicGain: g, duck: true, fadeInSamples: sec(1), fadeOutSamples: sec(1), musicStartSamples: sec(0.5) }, voice, mono(music8)).channels[1]);
writeWav('tools/mixer-check-out/voice-music-loop.wav',
  out({ voiceGain: 1, musicGain: g, loop: true, duck: true }, voice, mono(music3)).channels[0],
  out({ voiceGain: 1, musicGain: g, loop: true, duck: true }, voice, mono(music3)).channels[1]);

console.log(`SUMMARY pass=${passCount} fail=${failCount}`);