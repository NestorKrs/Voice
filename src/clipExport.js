// Pure clip export helpers for a later clip editor. No DOM, no file writes.

import { sliceAll, fadeSamples, uniqueNames, nameFromText } from './clipSlices.js';
import { buildCutListCsv } from './clipCsv.js';

function selectedIndexes(only, count) {
  if (only == null) return Array.from({ length: count }, (_, i) => i);
  const set = new Set();
  for (const i of only) {
    if (Number.isInteger(i) && i >= 0 && i < count) set.add(i);
  }
  return [...set].sort((a, b) => a - b);
}

function fadeFromArray(fades) {
  return (index) => {
    const entry = fades[index];
    return { inN: entry ? entry.inN : 0, outN: entry ? entry.outN : 0 };
  };
}

function effectiveNames(names, count, texts) {
  const padded = Array.from({ length: count }, (_, i) => {
    const typed = names[i];
    if (typeof typed === 'string' && typed.trim() !== '') return typed;
    return texts ? nameFromText(texts[i]) : '';
  });
  return uniqueNames(padded);
}

export function clipFileNames(names, count, ext, texts) {
  return effectiveNames(names, count, texts).map((name) => name + '.' + ext);
}

export async function buildClipFiles({
  samples, rate, segments, names, texts, format, fadeMs, encode, fadeIn, fadeOut, fadeClips, fades, only,
}) {
  let fade;
  if (Array.isArray(fades)) {
    fade = fadeFromArray(fades);
  } else if (fadeIn === undefined && fadeOut === undefined) {
    fade = fadeMs ? fadeSamples(fadeMs, rate) : 0;
  } else {
    const n = fadeMs ? fadeSamples(fadeMs, rate) : 0;
    const selected = fadeClips == null ? null : new Set(fadeClips);
    fade = (index) => (selected && !selected.has(index)
      ? 0
      : { inN: fadeIn ? n : 0, outN: fadeOut ? n : 0 });
  }
  const clips = sliceAll(samples, segments, fade);
  const fileNames = clipFileNames(names, segments.length, format, texts);
  const files = [];
  const skipped = [];

  for (const i of selectedIndexes(only, segments.length)) {
    if (clips[i].length === 0) {
      skipped.push(i + 1);
      continue;
    }
    let bytes;
    try {
      bytes = await encode(clips[i], rate, format);
    } catch (e) {
      throw new Error('Clip ' + (i + 1) + ': ' + (e && e.message ? e.message : 'could not encode'));
    }
    files.push({ name: fileNames[i], bytes, start: segments[i].start, end: segments[i].end });
  }

  return { files, skipped };
}

export function buildCutListFile({ names, segments, rate, texts, only }) {
  const bases = effectiveNames(names, segments.length, texts);
  const clips = selectedIndexes(only, segments.length).map((i) => ({
    name: bases[i],
    start: segments[i].start,
    end: segments[i].end,
  }));
  return {
    name: 'cut-list.csv',
    bytes: new TextEncoder().encode(buildCutListCsv(clips, rate)),
  };
}

export async function buildZipEntries(args) {
  const { files, skipped } = await buildClipFiles(args);
  const cutList = buildCutListFile(args);
  return {
    entries: [...files.map((file) => ({ name: file.name, bytes: file.bytes })), cutList],
    skipped,
  };
}
