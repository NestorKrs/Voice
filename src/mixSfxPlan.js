// Pure effects schedule plan for the Mixer sfx lane. No DOM, no Date.
// Works on SLICED clips (lengthSamples after sliceTrim); the envelope
// convention matches renderSfxBus in mixSfxRender.js exactly.
import { normalizeSfxClip } from './mixSfx.js';

function normalized(clip, rate, audibleHint) {
  const src = clip && typeof clip === 'object' ? clip : {};
  let fullSec = null;
  if (Number.isFinite(src.lengthSamples) && src.lengthSamples >= 0 && Number.isFinite(rate) && rate > 0) {
    fullSec = src.lengthSamples / rate;
  } else if (Number.isFinite(src.fullSec) && src.fullSec >= 0) {
    fullSec = src.fullSec;
  } else if (Number.isFinite(audibleHint) && audibleHint >= 0) {
    fullSec = audibleHint;
  } else {
    fullSec = 0;
  }
  return normalizeSfxClip({
    ...src,
    fullSec,
    trimStartSec: 0,
    trimEndSec: fullSec,
  });
}

function rates(clip, rate, audibleSec) {
  const norm = normalized(clip, rate, audibleSec);
  const fi = Number.isFinite(rate) && rate > 0 ? Math.round(norm.fadeInSec * rate) / rate : norm.fadeInSec;
  const fo = Number.isFinite(rate) && rate > 0 ? Math.round(norm.fadeOutSec * rate) / rate : norm.fadeOutSec;
  return { norm, fi, fo };
}

export function sfxGainAt(clip, rate, tSec, audibleSec) {
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  if (!Number.isFinite(tSec) || !Number.isFinite(audibleSec) || audibleSec < 0) return 0;
  if (tSec < 0 || tSec > audibleSec) return 0;
  const { norm, fi, fo } = rates(clip, rate, audibleSec);
  const gain = norm.gain;
  let g = gain;
  if (fi > 0 && tSec < fi) g = Math.min(g, (gain * tSec) / fi);
  if (fo > 0 && tSec >= audibleSec - fo) g = Math.min(g, (gain * (audibleSec - tSec)) / fo);
  return g;
}

export function sfxGainPoints(clip, rate, audibleSec, fromSec) {
  if (!Number.isFinite(rate) || rate <= 0) return [];
  if (!Number.isFinite(audibleSec) || audibleSec < 0) return [];
  const from = Number.isFinite(fromSec) ? Math.max(0, fromSec) : 0;
  const { norm, fi, fo } = rates(clip, rate, audibleSec);
  const gain = norm.gain;

  const raw = [{ t: 0, v: sfxGainAt(clip, rate, 0, audibleSec) }];
  if (fi + fo > audibleSec) {
    raw.push({
      t: (audibleSec * fi) / (fi + fo),
      v: (gain * audibleSec) / (fi + fo),
    });
  } else {
    if (fi > 0) raw.push({ t: fi, v: gain });
    if (fo > 0) raw.push({ t: audibleSec - fo, v: gain });
  }
  raw.push({ t: audibleSec, v: sfxGainAt(clip, rate, audibleSec, audibleSec) });

  raw.sort((a, b) => a.t - b.t);
  const deduped = [];
  for (const point of raw) {
    const last = deduped[deduped.length - 1];
    if (last && Math.abs(last.t - point.t) <= 1e-12) {
      deduped[deduped.length - 1] = point;
    } else {
      deduped.push(point);
    }
  }

  const kept = deduped.filter((point) => point.t > from + 1e-12);
  return [{ t: from, v: sfxGainAt(clip, rate, from, audibleSec) }, ...kept];
}

export function sfxSchedule({ clips, rate, durationSec, positionSec } = {}) {
  if (!Number.isFinite(rate) || rate <= 0) return [];
  if (!Number.isFinite(durationSec) || durationSec < 0) return [];
  if (!Array.isArray(clips)) return [];
  const position = Number.isFinite(positionSec) ? positionSec : 0;

  const entries = [];
  for (const clip of clips) {
    if (!clip || typeof clip !== 'object') continue;
    if (!Number.isFinite(clip.lengthSamples) || clip.lengthSamples <= 0) continue;
    // A field supplied but non-finite cannot be scheduled; omitted fields
    // fall back to the normalizeSfxClip defaults instead.
    const supplied = [clip.offsetSec, clip.gain, clip.fadeInSec, clip.fadeOutSec];
    if (supplied.some((v) => v !== undefined && !Number.isFinite(v))) continue;

    const norm = normalized(clip, rate, null);
    if (!Number.isFinite(norm.offsetSec) || !Number.isFinite(norm.gain)
      || !Number.isFinite(norm.fadeInSec) || !Number.isFinite(norm.fadeOutSec)) continue;

    const startIdx = Math.round(norm.offsetSec * rate);
    const startSec = startIdx / rate;
    const clipSec = clip.lengthSamples / rate;
    const audibleSec = norm.loop ? durationSec - startSec : clipSec;
    if (audibleSec <= 0) continue;
    const endSec = startSec + audibleSec;
    if (position >= endSec) continue;

    const whenSec = startSec > position ? startSec - position : 0;
    const elapsed = position - startSec;
    let bufferOffsetSec = 0;
    if (elapsed > 0) {
      bufferOffsetSec = norm.loop ? elapsed % clipSec : elapsed;
    }
    const fromSec = Math.max(0, elapsed);
    const points = sfxGainPoints(clip, rate, audibleSec, fromSec)
      .map((point) => ({ t: point.t - fromSec + whenSec, v: point.v }));

    entries.push({
      id: norm.id,
      whenSec,
      bufferOffsetSec,
      loop: norm.loop,
      endSec,
      points,
    });
  }
  return entries;
}
