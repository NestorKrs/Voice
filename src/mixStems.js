// The three Mixer stems for the Blender push: voice only, effects only and
// music only. Pure: reads the settings and returns WAV bytes; the Mixer state
// is never written. A group with no clips is skipped. Video is a reference,
// not a stem, so it is not rendered. Every stem uses the same voice length and
// active range, so the stems returned have the same sample count.
import { renderMix, encodeStereoWav } from './mixExport.js';
import { sliceRange } from './mixRange.js';

export function buildMixStems(settings) {
  const { voice, items, tracks, params, duckEnv, rate, totalSec, range } = settings;
  const tracksFor = (pick) => tracks.map((track) => ({ ...track, ...pick(track) }));
  const render = (name, pick, voiceGain) => {
    const has = name === 'mix-voice' || items.some((item) => (name === 'mix-effects' ? (item.track === 2 || item.track === 3) : item.track === 1));
    if (!has) return null;
    const rendered = renderMix({ voice, items, tracks: tracksFor(pick), rate, params: { ...params, voiceGain }, duckEnv });
    if (range) {
      const sliced = sliceRange(rendered.left, rendered.right, rate, range);
      return { wav: encodeStereoWav(sliced.left, sliced.right, rate), name };
    }
    return { wav: encodeStereoWav(rendered.left, rendered.right, rate), name };
  };
  return [
    render('mix-voice', () => ({ volume: 0, mute: true }), params.voiceGain),
    render('mix-effects', (track) => track.track === 1 ? { volume: 0, mute: true } : track.track <= 3 ? { volume: track.volume, mute: track.mute } : { volume: 0, mute: true }, 0),
    render('mix-music', (track) => track.track === 1 ? { volume: track.volume, mute: track.mute } : { volume: 0, mute: true }, 0),
  ].filter(Boolean);
}