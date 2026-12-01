#!/usr/bin/env node
// Build the tag-library manifest from generated clip folders.
//
// Usage:
//   node tools/library/build-manifest.mjs --src <dir> --samples <file> \
//        --voices <file> --out <dir> [--force] [--date YYYY-MM-DD]
//
//   --src      folder holding one sub-folder per voice (audio files + cut-list.csv)
//   --samples  the samples.txt file (one "[tag] sentence" sample per block)
//   --voices   voices.json: [{ id, label, gender }]
//   --notes    optional JSON object { "<tag slug>": "short note" }
//   --out      destination folder; each audio file is copied to <out>/<voiceId>/<slug>.<ext>
//   --force    allow writing into a non-empty --out folder (nothing is ever deleted)
//   --date     the "generated" date written into the manifest (default: today)
//
// On any error every error is printed and the process exits 1 without writing.

import { readdirSync, readFileSync, mkdirSync, copyFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { buildManifest } from './manifest.js';

const USAGE = 'Usage: node tools/library/build-manifest.mjs --src <dir> --samples <file> --voices <file> [--notes <file>] --out <dir> [--force] [--date YYYY-MM-DD]';

function parseArgs(argv) {
  const opts = { force: false, date: null, src: null, samples: null, voices: null, notes: null, out: null };
  const valueFlag = { '--src': 'src', '--samples': 'samples', '--voices': 'voices', '--notes': 'notes', '--out': 'out', '--date': 'date' };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--force') { opts.force = true; continue; }
    if (valueFlag[a]) {
      const v = argv[i + 1];
      if (v === undefined) throw new Error('Missing value for ' + a);
      opts[valueFlag[a]] = v;
      i += 1;
      continue;
    }
    throw new Error('Unknown argument: ' + a);
  }
  return opts;
}

function readSources(srcDir, voices) {
  const sources = {};
  for (const v of voices) {
    const id = v && typeof v.id === 'string' ? v.id : '';
    if (id === '') continue;
    const dir = join(srcDir, id);
    // A missing folder for a listed voice is left out here; buildManifest reports it.
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
    const audio = [];
    let csv = null;
    for (const f of readdirSync(dir)) {
      const fp = join(dir, f);
      if (!statSync(fp).isFile()) continue;
      if (f === 'cut-list.csv') csv = readFileSync(fp, 'utf8');
      else audio.push({ name: f, size: statSync(fp).size });
    }
    sources[id] = { audio, csv: csv == null ? '' : csv };
  }
  return sources;
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    console.error(USAGE);
    process.exit(1);
  }
  if (!opts.src || !opts.samples || !opts.voices || !opts.out) {
    console.error(USAGE);
    process.exit(1);
  }
  const date = opts.date || new Date().toISOString().slice(0, 10);
  const samplesText = readFileSync(opts.samples, 'utf8');
  const voices = JSON.parse(readFileSync(opts.voices, 'utf8'));
  const sources = readSources(opts.src, voices);
  const notes = opts.notes ? JSON.parse(readFileSync(opts.notes, 'utf8')) : undefined;

  const { manifest, plan, errors, warnings } = buildManifest({ samplesText, voices, sources, generated: date, notes });
  if (errors.length > 0) {
    for (const e of errors) console.error('error: ' + e);
    process.exit(1);
  }

  if (existsSync(opts.out) && readdirSync(opts.out).length > 0 && !opts.force) {
    console.error('error: output folder is not empty: ' + opts.out + ' (use --force)');
    process.exit(1);
  }

  for (const item of plan) {
    const from = join(opts.src, item.voiceId, item.from);
    const to = join(opts.out, item.to);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
  }
  mkdirSync(opts.out, { recursive: true });
  writeFileSync(join(opts.out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  const mb = (bytes) => (bytes / 1048576).toFixed(2);
  let totalClips = 0;
  let totalBytes = 0;
  for (const v of manifest.voices) {
    const bytes = sources[v.id].audio.reduce((a, b) => a + b.size, 0);
    totalClips += v.clips;
    totalBytes += bytes;
    console.log('voice ' + v.id + ': ' + v.clips + ' clips, ' + mb(bytes) + ' MB');
  }
  for (const w of warnings) console.log('warning: ' + w);
  console.log('total: ' + totalClips + ' clips, ' + mb(totalBytes) + ' MB');
}

main();