// Plan-versus-export parity: music gain the plan gives vs what mixDown applies.
// Dev tool: no dependency, no network. Run: node tools/mixer-parity.mjs
import { mixDown } from '../src/mixCore.js';
import { buildMixPlan, fadeValueAt } from '../src/mixPlan.js';

const RATE = 16000;
const LENGTH = 8;
const N = RATE * LENGTH;

// Params: fade in 1 s, fade out 1 s, offset 0.5 s, loop on, 3 s music of value 0.5,
// silent voice, no ducking, music gain = DEFAULT_PARAMS.musicGain (0.5).
const params = {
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
const voice = new Float32Array(N); // silent

const plan = buildMixPlan({ voiceLength: N, musicLength: M3, rate: RATE, params, duck: null });
const result = mixDown({
  voice,
  music: { channels: [music3] },
  rate: RATE,
  options: {
    voiceGain: params.voiceGain,
    musicGain: params.musicGain,
    musicStartSamples: Math.round(params.musicStartSec * RATE),
    loop: params.loop,
    fadeInSamples: Math.round(params.fadeInSec * RATE),
    fadeOutSamples: Math.round(params.fadeOutSec * RATE),
    duck: false,
  },
});

const times = [0, 0.25, 0.5, 0.75, 1.0, 1.5, 4, 7, 7.5, 7.9];
let maxDiff = 0;
console.log('time planGain exportGain diff');
for (const t of times) {
  const i = Math.round(t * RATE);
  const planGain = fadeValueAt(plan, t) * params.musicGain;
  const exportGain = result.channels[0][i] / 0.5;
  const diff = Math.abs(planGain - exportGain);
  maxDiff = Math.max(maxDiff, diff);
  console.log(`${t} ${planGain} ${exportGain} ${diff}`);
}
console.log(`MAXDIFF ${maxDiff}`);
console.log(maxDiff > 0.02 ? 'FAIL parity' : 'PASS parity');