// Delivery tag catalogue for the Text panel. Pure data plus two lookups.
// Tags are HeyGen's official "Common tags" (plus the official Tone list), lowercase English, no closing tag.

export const TAG_CATEGORIES = [
  { id: 'emotion', label: 'Emotion', tags: ['happy', 'sad', 'angry', 'excited', 'nervous', 'frustrated', 'surprised', 'scared', 'sarcastic', 'warm', 'serious', 'calm', 'on the verge of tears', 'barely containing excitement', 'deadpan, dry humor'] },
  { id: 'delivery', label: 'Delivery', tags: ['whispers', 'softly', 'shouts', 'deep voice', 'trembling voice', 'stammers', 'sings', 'slowly', 'quickly', 'pause', 'hesitates', 'trying not to laugh', 'through gritted teeth', 'voice dropping to a whisper', 'building to a shout', 'loudly', 'quietly', 'murmurs', 'rushed', 'monotone'] },
  { id: 'acoustic', label: 'Acoustic event', tags: ['laughs', 'chuckles', 'giggles', 'sighs', 'gasps', 'sobs', 'sniffles', 'coughs', 'clears throat', 'groans', 'scoffs', 'hmm'] },
  { id: 'scenario', label: 'Scenario', tags: ['as if sharing a secret', 'like a sports commentator', 'like reading a bedtime story'] },
  { id: 'tone', label: 'Tone', tags: ['firm', 'stern', 'authoritative', 'gentle', 'cheerful', 'encouraging', 'reassuring', 'confident'] },
];

export const RETEST_TAGS = [];

// The owner tested the tag list on this model.
export const TAGS_TESTED_ON = 'heygen/heygen-voice-1-turbo:free';

export function allTags() {
  return TAG_CATEGORIES.flatMap((c) => c.tags);
}

export function isKnownTag(name) {
  const needle = (typeof name === 'string' ? name : '').trim().toLowerCase();
  if (needle === '') return false;
  return TAG_CATEGORIES.some((c) => c.tags.some((t) => t.toLowerCase() === needle));
}