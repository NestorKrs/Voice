import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(join(here, '..', rel), 'utf8');

// The modules the mixer's clip engine lives in. Every name MixerPanel.jsx
// uses from these must be imported from that module or declared in the panel.
const CLIP_ENGINE_MODULES = [
  'mixSaveV2.js',
  'mixClipsRender.js',
  'mixClips.js',
  'mixClipPlan.js',
  'mixClipsSave.js',
];

// Replace comments and string literals with spaces, keeping every character
// position. A name in a comment or a string then never counts as a use, and
// the import module paths stay readable from the raw source.
const mask = (source) => {
  let out = '';
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') { out += ' '; i += 1; }
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      out += '  ';
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        out += source[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      if (i < source.length) { out += '  '; i += 2; }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      out += quote;
      i += 1;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === '\\') { out += '  '; i += 2; continue; }
        out += source[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      if (i < source.length) { out += quote; i += 1; }
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
};

// name -> the modules it is imported from
const importedFrom = (masked) => {
  const found = new Map();
  const re = /^import\s+([^;\n]*?)\s+from\s*['"]([^'"]+)['"];?\s*$/gm;
  let match;
  while ((match = re.exec(masked)) !== null) {
    const clause = match[1].trim();
    const names = [];
    const def = clause.match(/^([A-Za-z0-9_$]+)\s*(?=,|$)/);
    if (def) names.push(def[1]);
    const ns = clause.match(/\*\s*as\s+([A-Za-z0-9_$]+)/);
    if (ns) names.push(ns[1]);
    const braces = clause.match(/\{([^}]*)\}/);
    if (braces) {
      for (const part of braces[1].split(',')) {
        const name = part.trim().split(/\s+as\s+/).pop();
        if (name) names.push(name);
      }
    }
    const module = match[2];
    for (const name of names) {
      if (!found.has(name)) found.set(name, []);
      found.get(name).push(module);
    }
  }
  return found;
};

const declared = (masked) => new Set(
  [...masked.matchAll(/^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_$]+)/gm)]
    .map((m) => m[1]),
);

const exportNames = (source) => [...source.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z0-9_$]+)/gm)]
  .map((m) => m[1]);

test('MixerPanel.jsx imports or declares every clips-engine name it uses', () => {
  const panel = read('src/MixerPanel.jsx');
  // Import clauses are read from the raw source: the module path is a string
  // literal, and the mask below blanks string contents, so the path would be
  // unreadable there. Declarations and uses are read from the mask.
  const imports = importedFrom(panel);
  const masked = mask(panel);
  const local = declared(masked);
  const missing = [];

  for (const file of CLIP_ENGINE_MODULES) {
    for (const name of exportNames(read('src/' + file))) {
      const sources = imports.get(name);
      const importedHere = sources && sources.some((m) => m === './' + file || m.endsWith('/' + file));
      const used = new RegExp('(?<![\\w$.])' + name + '(?![\\w$])').test(masked);
      if (!importedHere && !local.has(name) && used) missing.push(file + ': ' + name);
    }
  }

  assert.deepEqual(
    missing,
    [],
    'MixerPanel.jsx uses these clips-engine names without importing them from their module or declaring them: ' + missing.join(', '),
  );
});