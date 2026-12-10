// In-memory Mixer session snapshot. Nothing here touches storage: the
// snapshot lives in a ref and dies with the page. SESSION_FIELDS is exactly
// the user work a Mixer session must keep across an open/close round trip:
// the voice, the music file and buffer, the trim, the undo/redo history, the
// effects and their audio buffers, the five music numbers, the range, the
// loop, the folder panel, the zoom/pan view, the effect gains/duck and the
// playhead. Playback itself is not stored: the panel starts stopped.

export const SESSION_FIELDS = [
  'scope',
  'voiceInfo',
  'musicInfo',
  'musicTrim',
  'params',
  'history',
  'sfxClips',
  'sfxBuffers',
  'voice',
  'music',
  'musicFile',
  'range',
  'loopPlay',
  'browserOpen',
  'mixView',
  'sfxMasterGain',
  'sfxDuck',
  'videoFile',
  'videoName',
  'videoDuration',
  'videoOffset',
  'videoMuted',
  'videoVolume',
  'videoAudioRemoved',
  'position',
  'blockOffsets',
];

const isSessionObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

// Maps and arrays are copied so a snapshot cannot be changed through the
// live object later; everything else is a reference that the panel owns.
const copyField = (value) => {
  if (value instanceof Map) return new Map(value);
  if (Array.isArray(value)) return value.slice();
  return value;
};

const pickFields = (source) => {
  const picked = {};
  for (const key of SESSION_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const value = source[key];
    if (value === undefined) continue;
    picked[key] = copyField(value);
  }
  return picked;
};

// takeSnapshot(values) returns a new object holding only the session fields.
// Values that are absent or undefined stay absent; the input is not modified.
export function takeSnapshot(values) {
  if (!isSessionObject(values)) return null;
  return pickFields(values);
}

// readSnapshot(snapshot) returns null for a non-object, otherwise a copy with
// only the session fields. Missing fields are absent, never invented.
export function readSnapshot(snapshot) {
  if (!isSessionObject(snapshot)) return null;
  return pickFields(snapshot);
}