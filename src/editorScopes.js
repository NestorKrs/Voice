// Editor scope options from the chunks that already have audio. No cache, network or UI access.

export function readyRun(readyFlags) {
  let n = 0;
  while (n < readyFlags.length && readyFlags[n]) n += 1;
  return n;
}

export function editorScopeOptions(readyFlags, labelOf) {
  const flags = Array.isArray(readyFlags) ? readyFlags : [];
  const run = readyRun(flags);
  const options = [];
  if (flags.length > 0 && run === flags.length) {
    options.push({ value: 'all', label: 'Whole text (joined)' });
  } else if (run >= 2) {
    options.push({ value: 'ready', label: 'Ready chunks 1 to ' + run + ' (joined)' });
  }
  flags.forEach((ready, i) => {
    if (ready) options.push({ value: 'chunk-' + i, label: labelOf(i) });
  });
  return options;
}
