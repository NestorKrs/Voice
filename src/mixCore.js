// Mix a mono voice track with optional music into a stereo pair. Pure ESM.
import { duckEnvelope, gainAtSample } from './mixDuck.js';

const LIMIT_CEILING = 0.99;

function musicSampleAt(channel, m) {
  return m >= 0 && m < channel.length ? channel[m] : 0;
}

export function mixDown({ voice, music, rate, options }) {
  const opts = options || {};
  const voiceGain = opts.voiceGain === undefined ? 1 : opts.voiceGain;
  const musicGain = opts.musicGain === undefined ? 1 : opts.musicGain;
  const musicStartSamples = opts.musicStartSamples === undefined ? 0 : opts.musicStartSamples;
  const loop = Boolean(opts.loop);
  const fadeInSamples = opts.fadeInSamples === undefined ? 0 : opts.fadeInSamples;
  const fadeOutSamples = opts.fadeOutSamples === undefined ? 0 : opts.fadeOutSamples;
  const duck = Boolean(opts.duck);
  const duckEnv = opts.duckEnv || null;
  const duckOptions = opts.duckOptions || {};
  const limit = opts.limit === undefined ? true : opts.limit;

  const n = voice.length;
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  if (n === 0) return { channels: [left, right], peak: 0, scaled: false };

  const sfxLeft = opts.sfx ? opts.sfx.left : null;
  const sfxRight = opts.sfx ? opts.sfx.right : null;
  const clipsLeft = opts.clips ? opts.clips.left : null;
  const clipsRight = opts.clips ? opts.clips.right : null;
  const hasSfx = Boolean(opts.sfx && ((sfxLeft && sfxLeft.length > 0) || (sfxRight && sfxRight.length > 0)));
  const hasClips = Boolean(opts.clips && ((clipsLeft && clipsLeft.length > 0) || (clipsRight && clipsRight.length > 0)));
  if (hasSfx && (!sfxLeft || !sfxRight || sfxLeft.length !== n || sfxRight.length !== n)) {
    throw new Error('Effects bus length does not match the voice.');
  }
  if (hasClips && (!clipsLeft || !clipsRight || clipsLeft.length !== n || clipsRight.length !== n)) {
    throw new Error('Clips bus length does not match the voice.');
  }

  const musicChannels = music && music.channels ? music.channels : null;
  const musicLength = musicChannels && musicChannels.length > 0 ? musicChannels[0].length : 0;
  const hasMusic = musicLength > 0;
  const musicLeft = hasMusic ? musicChannels[0] : null;
  const musicRight = hasMusic && musicChannels.length > 1 ? musicChannels[1] : musicLeft;

  // The video track is a mono PCM bus placed at offsetSec on the same timeline
  // as the voice. It ducks under the voice when the video duck is on; the music
  // uses the combined envelope passed in duckEnv. Gain is 0 when the video
  // audio is muted.
  const videoChannels = opts.video && opts.video.channels ? opts.video.channels : null;
  const videoOffset = opts.video && Number.isFinite(opts.video.offsetSec) ? opts.video.offsetSec : 0;
  const videoLoop = Boolean(opts.video && opts.video.loop);
  const videoSeconds = opts.video && Number.isFinite(opts.video.seconds)
    ? opts.video.seconds
    : (videoChannels ? videoChannels.length / rate : 0);
  const videoGain = opts.video && opts.video.gain !== undefined ? opts.video.gain : 1;
  const hasVideo = Boolean(videoChannels && videoChannels.length > 0 && videoSeconds > 0);
  const videoDuck = Boolean(opts.videoDuck);
  const videoDuckEnv = opts.videoDuckEnv || null;

  const env = duckEnv && hasMusic ? duckEnv : (duck && hasMusic ? duckEnvelope(voice, rate, duckOptions) : null);

  let peak = 0;
  for (let i = 0; i < n; i += 1) {
    const voiceSample = voice[i] * voiceGain;
    let musicLeftSample = 0;
    let musicRightSample = 0;
    if (hasMusic) {
      // Clip position before any loop wrap: fades belong to the clip, so the
      // fade-in measures from the clip start even when it starts before the
      // mix, and the fade-out measures to the clip end (with loop, to the
      // mix end, since the clip repeats until then; see mixPlan.js).
      const clipPos = i - musicStartSamples;
      let m = clipPos;
      if (m < 0) {
        m = -1;
      } else if (m >= musicLength) {
        m = loop ? m % musicLength : -1;
      }
      if (m >= 0) {
        const fadeInGain = fadeInSamples > 0
          ? Math.max(0, Math.min(1, (clipPos + 1) / fadeInSamples))
          : 1;
        const remaining = loop ? n - i : musicLength - clipPos;
        const fadeOutGain = fadeOutSamples > 0 ? Math.max(0, Math.min(1, remaining / fadeOutSamples)) : 1;
        const duckGain = env ? gainAtSample(env, i) : 1;
        const scale = musicGain * fadeInGain * fadeOutGain * duckGain;
        musicLeftSample = musicSampleAt(musicLeft, m) * scale;
        musicRightSample = musicSampleAt(musicRight, m) * scale;
      }
    }
    let videoSample = 0;
    if (hasVideo) {
      // Sample-domain placement: the offset and end are rounded once, so an
      // exact boundary (offset 0.1 s + 0.25 s video at rate 100) lands on the
      // first silent sample instead of one sample early through float error.
      const start = Math.round(videoOffset * rate);
      const end = Math.min(start + videoChannels.length, Math.round((videoOffset + videoSeconds) * rate));
      const videoDuckGain = videoDuck && videoDuckEnv ? gainAtSample(videoDuckEnv, i) : 1;
      if (videoLoop) {
        if (i >= start) {
          const period = Math.max(1, Math.round(videoSeconds * rate));
          const index = (i - start) % period;
          if (index < videoChannels.length) videoSample = videoChannels[index] * videoGain * videoDuckGain;
        }
      } else if (i >= start && i < end) {
        videoSample = videoChannels[i - start] * videoGain * videoDuckGain;
      }
    }
    const l = voiceSample + musicLeftSample + (hasClips ? clipsLeft[i] : 0) + (hasSfx ? sfxLeft[i] : 0) + videoSample;
    const r = voiceSample + musicRightSample + (hasClips ? clipsRight[i] : 0) + (hasSfx ? sfxRight[i] : 0) + videoSample;
    left[i] = l;
    right[i] = r;
    const absL = Math.abs(l);
    const absR = Math.abs(r);
    if (absL > peak) peak = absL;
    if (absR > peak) peak = absR;
  }

  let scaled = false;
  if (limit && peak > LIMIT_CEILING) {
    const factor = LIMIT_CEILING / peak;
    for (let i = 0; i < n; i += 1) {
      left[i] *= factor;
      right[i] *= factor;
    }
    scaled = true;
  }

  return { channels: [left, right], peak, scaled };
}