// Ducking envelope for mixing a voice track under music. Pure ESM, no imports.

export const DUCK_FRAME_MS = 10;

// First-pass timings (attack 40, hold 400, release 500 ms); the owner tunes by ear.
export const DEFAULT_DUCK = {
  amountDb: -12,
  thresholdDb: -45,
  attackMs: 40,
  releaseMs: 500,
  holdMs: 400,
};

function resolveOptions(options) {
  const o = options || {};
  const pick = (key) => (o[key] === undefined ? DEFAULT_DUCK[key] : o[key]);
  // A time of 0 disables that part (stepwise attack/release, no hold).
  const time = (key) => {
    const v = pick(key);
    return Number.isFinite(v) ? Math.max(0, v) : DEFAULT_DUCK[key];
  };
  return {
    amountDb: Math.min(0, pick('amountDb')),
    thresholdDb: pick('thresholdDb'),
    attackMs: time('attackMs'),
    releaseMs: time('releaseMs'),
    holdMs: time('holdMs'),
  };
}

export function duckEnvelope(voice, rate, options) {
  const opts = resolveOptions(options);
  const frameSize = Math.max(1, Math.round((rate * DUCK_FRAME_MS) / 1000));
  const frameCount = Math.ceil(voice.length / frameSize);
  const frames = new Float32Array(frameCount);
  if (frameCount === 0) return { frames, frameSize };

  const holdFrames = Math.round(opts.holdMs / DUCK_FRAME_MS);
  const duckLinear = Math.pow(10, opts.amountDb / 20);

  let lastActive = -1;
  let prev = 1;
  for (let i = 0; i < frameCount; i += 1) {
    const start = i * frameSize;
    const end = Math.min(start + frameSize, voice.length);
    let sum = 0;
    for (let j = start; j < end; j += 1) sum += voice[j] * voice[j];
    const rms = end > start ? Math.sqrt(sum / (end - start)) : 0;
    const loud = rms > 0 && 20 * Math.log10(rms) > opts.thresholdDb;
    if (loud) lastActive = i;
    const active = loud || (lastActive >= 0 && i - lastActive <= holdFrames);
    const target = active ? duckLinear : 1;
    const tau = target < prev ? opts.attackMs : opts.releaseMs;
    const gain = tau <= 0
      ? target
      : prev + (target - prev) * (1 - Math.exp(-DUCK_FRAME_MS / tau));
    frames[i] = gain;
    prev = gain;
  }
  return { frames, frameSize };
}

export function gainAtSample(env, sampleIndex) {
  const { frames, frameSize } = env;
  const n = frames.length;
  if (n === 0) return 1;
  const pos = sampleIndex / frameSize - 0.5;
  if (pos <= 0) return frames[0];
  if (pos >= n - 1) return frames[n - 1];
  const k = Math.floor(pos);
  const frac = pos - k;
  return frames[k] * (1 - frac) + frames[k + 1] * frac;
}

// Downmix to mono and linearly resample to the target rate. Linear is enough
// for an envelope; the PCM is never heard. Returns an empty array when the
// input or a rate is missing/invalid.
export function resampleMono(channels, fromRate, toRate) {
  if (!Array.isArray(channels) || channels.length === 0) return new Float32Array(0);
  const from = Number.isFinite(fromRate) && fromRate > 0 ? fromRate : 0;
  const to = Number.isFinite(toRate) && toRate > 0 ? toRate : 0;
  if (from === 0 || to === 0) return new Float32Array(0);

  let mono = channels[0];
  if (channels.length > 1) {
    const length = channels[0] ? channels[0].length : 0;
    mono = new Float32Array(length);
    let used = 0;
    for (const channel of channels) {
      if (!channel || channel.length !== length) continue;
      for (let i = 0; i < length; i += 1) mono[i] += channel[i];
      used += 1;
    }
    if (used === 0) return new Float32Array(0);
    const scale = 1 / used;
    for (let i = 0; i < length; i += 1) mono[i] *= scale;
  }
  if (from === to) return mono;

  const outLength = Math.max(0, Math.round(mono.length * to / from));
  const out = new Float32Array(outLength);
  for (let i = 0; i < outLength; i += 1) {
    const pos = (i * from) / to;
    const k = Math.floor(pos);
    if (k >= mono.length - 1) {
      out[i] = mono[mono.length - 1];
      continue;
    }
    const frac = pos - k;
    out[i] = mono[k] + (mono[k + 1] - mono[k]) * frac;
  }
  return out;
}

// Element-wise minimum of two duck envelopes (same frame size; the shorter
// frames array decides the length). One null returns the other; both null null.
export function combineDuck(a, b) {
  if (!a) return b || null;
  if (!b) return a || null;
  const n = Math.min(a.frames.length, b.frames.length);
  const frames = new Float32Array(n);
  for (let i = 0; i < n; i += 1) frames[i] = Math.min(a.frames[i], b.frames[i]);
  return { frames, frameSize: a.frameSize };
}

// Build the duck envelope for a video and place it on the mix timeline: the
// video starts at offsetSec, the mix is mixLength samples long, and the video
// is resampled/downmixed to the voice rate first. Frames before the offset and
// after the video end are 1 (no duck); a negative offset drops the part of the
// video that starts before the mix. Returns null when there is no video audio.
export function alignDuckToMix(videoChannels, videoRate, offsetSec, voiceRate, mixLength, options) {
  if (!Array.isArray(videoChannels) || videoChannels.length === 0) return null;
  if (!(voiceRate > 0) || !(mixLength > 0)) return null;
  const mono = resampleMono(videoChannels, videoRate, voiceRate);
  if (mono.length === 0) return null;
  const raw = duckEnvelope(mono, voiceRate, options);
  const frameDuration = raw.frameSize / voiceRate;
  const offset = Number.isFinite(offsetSec) ? offsetSec : 0;
  const startFrame = Math.floor(offset / frameDuration);
  const frames = new Float32Array(Math.ceil(mixLength / raw.frameSize));
  frames.fill(1);
  if (startFrame >= 0) {
    for (let i = 0; i < raw.frames.length; i += 1) {
      const k = startFrame + i;
      if (k >= frames.length) break;
      frames[k] = raw.frames[i];
    }
  } else {
    const first = -startFrame;
    for (let i = first; i < raw.frames.length; i += 1) {
      const k = i - first;
      if (k >= frames.length) break;
      frames[k] = raw.frames[i];
    }
  }
  return { frames, frameSize: raw.frameSize };
}