// Pure mix export: render every clip (music and effects, tracks included) and
// encode it as a stereo WAV. No imports beyond the mix modules. The app does
// not import this yet.
import { mixDown } from './mixCore.js';
import { renderClipsBus } from './mixClipsRender.js';
import { buildClipPlan } from './mixClipPlan.js';
import { normalizeParams, MAX_MIX_VOICE_SECONDS } from './mixPlan.js';
import { padToSeconds } from './mixTimeline.js';
import { pcmToWav } from './audioFormat.js';

export function renderMix({ voice, items = [], tracks, rate, params, duckEnv, videoDuckEnv, totalSec, video }) {
  if (!voice || voice.length === 0) throw new Error('No voice audio.');
  const seconds = voice.length / rate;
  if (seconds > MAX_MIX_VOICE_SECONDS) {
    throw new Error(`Voice is too long for the Mixer (${Math.floor(seconds)} s, maximum ${MAX_MIX_VOICE_SECONDS} s). Choose a single chunk.`);
  }
  const p = normalizeParams(params || {});
  const mixTotalSec = Number.isFinite(totalSec) && totalSec > seconds ? totalSec : seconds;
  const paddedVoice = padToSeconds(voice, rate, mixTotalSec);
  const sameRate = (Array.isArray(items) ? items : []).filter((item) => !item.rate || item.rate === rate);
  // The export length is the voice/range length. A clip that runs past it is
  // cut at the boundary here rather than refused, so the render matches the
  // old "cut at the mix length" behaviour.
  const bounded = sameRate.map((item) => {
    if (item.loop || !Number.isFinite(item.fullSec)) return item;
    const available = mixTotalSec - item.offsetSec;
    if (available >= item.fullSec) return item;
    const fullSec = Math.max(0, available);
    return { ...item, fullSec, trimEndSec: Math.min(item.trimEndSec, fullSec) };
  });
  const boundedById = new Map(bounded.map((item) => [item.id, item]));
  const plan = buildClipPlan({ items: bounded, tracks, voiceLength: seconds, mixDurationSec: mixTotalSec });
  const byId = new Map(bounded.map((item) => [item.id, item]));
  const clips = plan.items.map((item) => {
    const original = byId.get(item.id) || {};
    const duck = original.duckEnv || (item.duck && duckEnv ? duckEnv : null) || null;
    return {
      id: item.id,
      channels: original.channels,
      fullSec: boundedById.get(item.id)?.fullSec ?? original.fullSec,
      trimStartSec: original.trimStartSec,
      trimEndSec: boundedById.get(item.id)?.trimEndSec ?? original.trimEndSec,
      offsetSec: item.startSec,
      fadeInSec: item.fadeInSec,
      fadeOutSec: item.fadeOutSec,
      loop: item.loop,
      effectiveGain: item.effectiveGain,
      track: item.track,
      crossfades: item.crossfades,
      duckEnv: duck,
    };
  });
  const bus = renderClipsBus({ clips, rate, totalSec: mixTotalSec });
  const result = mixDown({
    voice: paddedVoice,
    rate,
    options: {
      voiceGain: p.voiceGain,
      clips: bus,
      videoDuck: p.videoDuck,
      videoDuckEnv: videoDuckEnv || undefined,
      ...(video ? { video } : {}),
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