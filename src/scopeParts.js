// The part buttons for the Script, the Clip editor and the Mixer: one button per
// part, its state from the real chunk status and the selected part. Pure; no UI,
// cache or network access.

const STATE_TEXT = {
  'not-generated': 'not generated',
  generating: 'generating',
  ready: 'ready',
  failed: 'failed',
};

export function partState(status) {
  if (status === 'ready') return 'ready';
  if (status === 'generating') return 'generating';
  if (status === 'failed') return 'failed';
  return 'not-generated';
}

// statuses: one chunk status per part ('ready', 'generating', 'failed', anything
// else means queued). activeIndex is the part shown or playing. includeAll adds
// the joined option when at least two parts are ready. A part is disabled unless
// it is ready; the active part is never disabled by this function.
export function partOptions(statuses, activeIndex = -1, includeAll = false) {
  const flags = Array.isArray(statuses) ? statuses : [];
  const active = Number.isInteger(activeIndex) ? activeIndex : -1;
  const readyCount = flags.filter((status) => status === 'ready').length;
  const parts = [];
  if (includeAll && readyCount >= 2) {
    parts.push({ value: 'all', label: 'All', state: 'ready', active: false, disabled: false, title: 'All ready parts joined.', ariaLabel: 'All ready parts joined' });
  }
  flags.forEach((status, index) => {
    const state = partState(status);
    const isActive = index === active;
    parts.push({
      value: 'chunk-' + index,
      label: 'Part ' + (index + 1),
      state,
      active: isActive,
      disabled: status !== 'ready',
      title: 'Part ' + (index + 1),
      ariaLabel: 'Part ' + (index + 1) + ', ' + STATE_TEXT[state] + (isActive ? ', active' : ''),
    });
  });
  return parts;
}

// The part a panel opens on: Part 1 when it is ready, else the first ready part,
// else the first part. Never the joined scope.
export function preferredPart(options) {
  const list = Array.isArray(options) ? options : [];
  return list.find((option) => option.value === 'chunk-0' && option.state === 'ready')?.value
    || list.find((option) => option.state === 'ready' && String(option.value).startsWith('chunk-'))?.value
    || list.find((option) => String(option.value).startsWith('chunk-'))?.value
    || list[0]?.value || '';
}