// Pure mix export: render a voice+music mix and encode it as a stereo WAV.
// No imports beyond the mix modules. The app does not import this yet.
import { mixDown } from './mixCore.js';
import { renderSfxBus } from './mixSfxRender.js';
import { normalizeParams, MAX_MIX_VOICE_SECONDS } from './mixPlan.js';
import { padToSeconds } from './mixTimeline.js';
import { pcmToWav } from './audioFormat.js';

export function renderMix({ voice, music, rate, params, sfx, sfxDuckEnv, duckEnv, videoDuckEnv, totalSec, video }) {
  if (!voice || voice.length === 0) throw new Error('No voice audio.');
  const seconds = voice.length / rate;
  if (seconds > MAX_MIX_VOICE_SECONDS) {
    throw new Error(`Voice is too long for the Mixer (${Math.floor(seconds)} s, maximum ${MAX_MIX_VOICE_SECONDS} s). Choose a single chunk.`);
  }
  const p = normalizeParams(params);
  const mixTotalSec = Number.isFinite(totalSec) && totalSec > seconds ? totalSec : seconds;
  const paddedVoice = padToSeconds(voice, rate, mixTotalSec);
  const sfxPair = Array.isArray(sfx) && sfx.length > 0
    ? renderSfxBus({ clips: sfx, rate, totalSec: mixTotalSec, duckEnv: sfxDuckEnv || null })
    : null;
  const result = mixDown({
    voice: paddedVoice,
    music: music || null,
    rate,
    options: {
      voiceGain: p.voiceGain,
      musicGain: p.musicGain,
      musicStartSamples: Math.round(p.musicStartSec * rate),
      loop: p.loop,
      fadeInSamples: Math.round(p.fadeInSec * rate),
      fadeOutSamples: Math.round(p.fadeOutSec * rate),
      duck: duckEnv ? true : Boolean(p.duck),
      duckEnv: duckEnv || undefined,
      videoDuck: p.videoDuck,
      videoDuckEnv: videoDuckEnv || undefined,
      ...(video ? { video } : {}),
      ...(sfxPair ? { sfx: sfxPair } : {}),
    },
  });
  return { left: result.channels[0], right: result.channels[1], rate };
}

export function encodeStereoWav(left, right, rate) {
  if (left.length !== right.length) throw new Error('Left and right channels differ in length.');
  const n = left.length;
  const pcm = new Uint8Array(n * 4);
  const view = new DataView(pcm.buffer);
  for (let i = 0; i < n; i += 1) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(i * 4, Math.round(l * 32767), true);
    view.setInt16(i * 4 + 2, Math.round(r * 32767), true);
  }
  return pcmToWav(pcm, rate, 2);
}