// Label for a clip pushed to the Mixer voice lane: first two words, or a row
// fallback, with a case-insensitive suffix when another entry already uses it.

export function mixerClipLabel(name, rowNumber, takenLabels) {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  const base = words.slice(0, 2).join(' ') || 'Clip ' + rowNumber;
  const taken = new Set((takenLabels || []).map((label) => String(label).toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let suffix = 2;
  let candidate = base + ' ' + suffix;
  while (taken.has(candidate.toLowerCase())) {
    suffix += 1;
    candidate = base + ' ' + suffix;
  }
  return candidate;
}