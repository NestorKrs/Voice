// Pure library-manifest builder for the tag library. No file system, no DOM.
// Given the samples text, the voices list and the per-voice source folders
// (audio file list + cut-list.csv text), it returns the manifest, the copy plan
// and any errors or warnings. The file-system wrapper does the actual I/O.

import { allTags, TAG_CATEGORIES } from '../../src/deliveryTags.js';
import { BUILTIN_PROVIDERS } from '../../src/providers.js';
import { nameFromText } from '../../src/clipSlices.js';

const PROVIDER = 'heygen/heygen-voice-1-turbo:free';
const GENDERS = ['male', 'female', 'other'];
const MIN_MS = 500;
const MAX_MS = 30000;

function heygenVoices() {
  const heygen = BUILTIN_PROVIDERS.find((p) => p.id === 'heygen');
  return heygen && Array.isArray(heygen.voices) ? heygen.voices : [];
}

// A sample starts on every line that begins with "[". The tag is the text
// between the first "[" and the first "]"; the sentence is the rest of that
// line plus the following lines up to the next "[" line, joined by one space.
export function parseSamples(samplesText) {
  const lines = String(samplesText == null ? '' : samplesText).split(/\r?\n/);
  const raw = [];
  let cur = null;
  for (const line of lines) {
    if (/^\s*#/.test(line)) continue; // markdown heading: never part of a sample
    if (line.startsWith('[')) {
      if (cur) raw.push(cur);
      const close = line.indexOf(']');
      const tag = close === -1 ? line.slice(1) : line.slice(1, close);
      const rest = close === -1 ? '' : line.slice(close + 1);
      cur = { tag: tag.trim(), parts: [rest] };
    } else if (cur) {
      if (line.trim() === '') continue;
      cur.parts.push(line);
    }
  }
  if (cur) raw.push(cur);
  return raw.map((s) => ({ tag: s.tag, sentence: s.parts.map((p) => p.trim()).filter((p) => p !== '').join(' ') }));
}

export function slugify(tag) {
  return String(tag).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function categoryFor(tag) {
  const needle = tag.toLowerCase();
  return TAG_CATEGORIES.find((c) => c.tags.some((t) => t.toLowerCase() === needle)) || null;
}

// Minimal RFC-4180-ish line parser: handles double quotes and "" escapes.
function parseCsvLine(line) {
  const out = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"') {
        if (line[i + 1] === '"') { field += '"'; i += 1; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { out.push(field); field = ''; }
    else field += c;
  }
  out.push(field);
  return out;
}

export function parseCutList(csvText) {
  const lines = String(csvText == null ? '' : csvText).split(/\r?\n/).filter((l) => l !== '');
  if (lines.length === 0) return [];
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    rows.push({
      name: cols[0],
      startMs: Number(cols[1]),
      endMs: Number(cols[2]),
      durationMs: Number(cols[3]),
    });
  }
  return rows;
}

function baseName(fileName) {
  const dot = fileName.lastIndexOf('.');
  return dot === -1 ? fileName : fileName.slice(0, dot);
}

function extOf(fileName) {
  const dot = fileName.lastIndexOf('.');
  return dot === -1 ? '' : fileName.slice(dot + 1);
}

export function buildManifest({ samplesText, voices, sources, generated, notes } = {}) {
  const errors = [];
  const warnings = [];
  const voiceList = Array.isArray(voices) ? voices : [];
  const sourceMap = sources && typeof sources === 'object' ? sources : {};
  const samples = parseSamples(samplesText);

  // ---- samples: unknown tags, duplicates, empty sentences ----
  const known = new Set(allTags().map((t) => t.toLowerCase()));
  const seenTags = new Set();
  const usedTags = new Set();
  samples.forEach((s, i) => {
    const tag = s.tag.trim();
    const key = tag.toLowerCase();
    if (key === '' || !known.has(key)) {
      errors.push('Unknown tag: ' + tag + ' (sample ' + (i + 1) + ')');
      return;
    }
    if (seenTags.has(key)) {
      errors.push('Tag used twice: ' + tag);
      return;
    }
    seenTags.add(key);
    usedTags.add(key);
    if (s.sentence === '') errors.push('Sample has an empty sentence: ' + tag);
  });

  // ---- voices: duplicate ids, gender, source presence ----
  const voiceIds = new Set();
  const voiceListClean = [];
  voiceList.forEach((v) => {
    const id = v && typeof v.id === 'string' ? v.id : '';
    if (id === '') { errors.push('Voice with an empty id'); return; }
    if (voiceIds.has(id)) { errors.push('Duplicate voice id: ' + id); return; }
    voiceIds.add(id);
    if (!GENDERS.includes(v.gender)) errors.push('Bad gender for voice ' + id + ': ' + String(v.gender));
    if (!sourceMap[id]) errors.push('No source folder for voice ' + id);
    voiceListClean.push({ id, label: v.label, gender: v.gender });
  });
  Object.keys(sourceMap).forEach((id) => {
    if (!voiceIds.has(id)) errors.push('Source folder has no voice entry: ' + id);
  });

  // ---- per voice: CSV/audio/sample agreement, names, sizes ----
  const perVoice = {}; // id -> { rows, audioByBase }
  voiceListClean.forEach((v) => {
    const src = sourceMap[v.id];
    if (!src) return;
    const rows = parseCutList(src.csv);
    const audio = Array.isArray(src.audio) ? src.audio : [];
    const audioByBase = new Map();
    audio.forEach((a) => {
      if (a && typeof a.name === 'string') audioByBase.set(baseName(a.name), a);
    });
    perVoice[v.id] = { rows, audio, audioByBase };

    if (rows.length !== samples.length) {
      errors.push('Voice ' + v.id + ': CSV has ' + rows.length + ' rows but there are ' + samples.length + ' samples');
    }
    if (audio.length !== rows.length) {
      errors.push('Voice ' + v.id + ': ' + audio.length + ' audio files but CSV has ' + rows.length + ' rows');
    }
    rows.forEach((row, i) => {
      const match = audioByBase.get(row.name);
      if (!match) errors.push('Voice ' + v.id + ': no audio file for CSV name ' + row.name);
      else if (!(match.size > 0)) errors.push('Voice ' + v.id + ': audio file ' + match.name + ' is empty');
    });
  });

  // ---- build manifest + plan from the valid data ----
  const tagEntries = [];
  const plan = [];
  samples.forEach((s, i) => {
    const category = categoryFor(s.tag);
    if (!category) return; // unknown tag already reported
    const slug = slugify(s.tag);
    const files = {};
    const durationMs = {};
    voiceListClean.forEach((v) => {
      const pv = perVoice[v.id];
      if (!pv) return;
      const row = pv.rows[i];
      if (!row) return;
      const match = pv.audioByBase.get(row.name);
      const ext = match ? extOf(match.name) : 'pcm';
      files[v.id] = v.id + '/' + slug + '.' + ext;
      durationMs[v.id] = Math.round(row.durationMs);

      const expected = nameFromText(s.sentence);
      const actual = row.name.replace(/-\d+$/, '');
      if (expected !== actual) {
        warnings.push('Voice ' + v.id + ' row ' + (i + 1) + ': name ' + row.name + ' but expected ' + expected);
      }
      const dur = durationMs[v.id];
      if (dur < MIN_MS || dur > MAX_MS) {
        warnings.push('Voice ' + v.id + ' row ' + (i + 1) + ': clip ' + row.name + ' is ' + dur + ' ms (outside ' + MIN_MS + '-' + MAX_MS + ')');
      }
    });
    tagEntries.push({ id: slug, category: category.id, tag: s.tag, sentence: s.sentence, files, durationMs });
  });

  // The copy plan is grouped by voice: every voice's clips in sample order.
  voiceListClean.forEach((v) => {
    const pv = perVoice[v.id];
    if (!pv) return;
    samples.forEach((s, i) => {
      const row = pv.rows[i];
      if (!row) return;
      const match = pv.audioByBase.get(row.name);
      const ext = match ? extOf(match.name) : 'pcm';
      const slug = slugify(s.tag);
      plan.push({ voiceId: v.id, from: match ? match.name : row.name, to: v.id + '/' + slug + '.' + ext });
    });
  });

  // ---- notes (optional): attach to a tag, warn on an unmatched slug ----
  if (notes && typeof notes === 'object') {
    const bySlug = new Map(tagEntries.map((t) => [t.id, t]));
    for (const slug of Object.keys(notes)) {
      const entry = bySlug.get(slug);
      if (!entry) { warnings.push('Note for ' + slug + ' matches no tag'); continue; }
      const text = String(notes[slug] == null ? '' : notes[slug]).trim();
      if (text === '') continue;
      if (text.length > 120) { errors.push('Note for ' + slug + ' is longer than 120 characters'); continue; }
      entry.note = text;
    }
  }

  // ---- warnings that are not per-clip ----
  const official = allTags();
  if (samples.length !== official.length) {
    const missing = official.filter((t) => !usedTags.has(t.toLowerCase()));
    warnings.push('Expected ' + official.length + ' tags but found ' + samples.length + ' samples; missing: ' + missing.join(', '));
  }
  const heygen = heygenVoices();
  voiceListClean.forEach((v) => {
    if (!heygen.includes(v.id)) warnings.push('Voice ' + v.id + ' is not in the HeyGen voice list');
  });

  const manifest = {
    version: 1,
    provider: PROVIDER,
    generated: generated == null ? '' : generated,
    voices: voiceListClean.map((v) => ({ id: v.id, label: v.label, gender: v.gender, clips: samples.length })),
    tags: tagEntries,
  };

  return { manifest, plan, errors, warnings };
}