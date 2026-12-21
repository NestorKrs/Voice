// The part buttons for the clip editor and the Mixer: All when two or more parts are ready,
// then one button per part. Pure; no UI, cache or network access.

export function scopeButtonParts(readyFlags) {
  const flags = Array.isArray(readyFlags) ? readyFlags : [];
  const readyCount = flags.filter(Boolean).length;
  const parts = [];
  if (readyCount >= 2) parts.push({ value: 'all', label: 'All', disabled: false, title: 'All ready parts joined.' });
  flags.forEach((isReady, index) => {
    parts.push({
      value: 'chunk-' + index,
      label: 'Part ' + (index + 1),
      disabled: !isReady,
      title: isReady ? undefined : 'Not ready',
    });
  });
  return parts;
}