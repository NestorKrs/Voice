import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildCutListCsv } from '../src/clipCsv.js';
import { nameFromText } from '../src/clipSlices.js';
import { buildManifest } from '../tools/library/manifest.js';

const RATE = 1000; // 1 sample = 1 ms, so sample counts read as milliseconds
const WRAPPER = new URL('../tools/library/build-manifest.mjs', import.meta.url).pathname;

// Build a source folder's { audio, csv } from sentences and per-clip ms.
// Names come from nameFromText, the CSV from buildCutListCsv (round trip).
function voiceSource(sentences, durations, ext = 'pcm') {
  const names = sentences.map((s) => nameFromText(s));
  let t = 0;
  const rows = names.map((n, i) => {
    const start = t;
    const end = t + (durations ? durations[i] : 1000);
    t = end;
    return { name: n, start, end };
  });
  const audio = names.map((n, i) => ({ name: n + '.' + ext, size: durations ? durations[i] : 1000 }));
  return { audio, csv: csvFor(rows) };
}

function csvFor(rows) {
  return buildCutListCsv(rows.map((r) => ({ name: r.name, start: r.start, end: r.end })), RATE);
}

function runWrapper(args) {
  try {
    const out = execFileSync('node', [WRAPPER, ...args], { encoding: 'utf8' });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status, out: (e.stdout || '') + (e.stderr || '') };
  }
}

const CLEAN_SAMPLES = '[happy] She smiled.\n[firm] He agreed.\n';
const CLEAN_VOICES = [
  { id: 'nadine', label: 'Nadine', gender: 'female' },
  { id: 'bram', label: 'Bram', gender: 'male' },
];

function cleanSources() {
  return {
    nadine: voiceSource(['She smiled.', 'He agreed.']),
    bram: voiceSource(['She smiled.', 'He agreed.']),
  };
}

test('clean two-voice run produces the exact manifest and plan', () => {
  const r = buildManifest({ samplesText: CLEAN_SAMPLES, voices: CLEAN_VOICES, sources: cleanSources(), generated: '2026-12-01' });
  assert.deepEqual(r.errors, []);
  const expected = {
    version: 1,
    provider: 'heygen/heygen-voice-1-turbo:free',
    generated: '2026-12-01',
    voices: [
      { id: 'nadine', label: 'Nadine', gender: 'female', clips: 2 },
      { id: 'bram', label: 'Bram', gender: 'male', clips: 2 },
    ],
    tags: [
      { id: 'happy', category: 'emotion', tag: 'happy', sentence: 'She smiled.', files: { nadine: 'nadine/happy.pcm', bram: 'bram/happy.pcm' }, durationMs: { nadine: 1000, bram: 1000 } },
      { id: 'firm', category: 'tone', tag: 'firm', sentence: 'He agreed.', files: { nadine: 'nadine/firm.pcm', bram: 'bram/firm.pcm' }, durationMs: { nadine: 1000, bram: 1000 } },
    ],
  };
  assert.deepEqual(r.manifest, expected);
  assert.deepEqual(r.plan, [
    { voiceId: 'nadine', from: 'She-smiled.pcm', to: 'nadine/happy.pcm' },
    { voiceId: 'nadine', from: 'He-agreed.pcm', to: 'nadine/firm.pcm' },
    { voiceId: 'bram', from: 'She-smiled.pcm', to: 'bram/happy.pcm' },
    { voiceId: 'bram', from: 'He-agreed.pcm', to: 'bram/firm.pcm' },
  ]);
});

test('samples parser joins multi-line sentences and ignores blank lines', () => {
  const samplesText = '[happy] She smiled.\n  and laughed out loud.\n\n[firm] He\nagreed.\n';
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['She smiled. and laughed out loud.', 'He agreed.']) };
  const r = buildManifest({ samplesText, voices, sources, generated: '2026-12-01' });
  assert.deepEqual(r.errors, []);
  assert.equal(r.manifest.tags[0].sentence, 'She smiled. and laughed out loud.');
  assert.equal(r.manifest.tags[1].sentence, 'He agreed.');
});

test('ERROR: unknown tag lists the tag', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['Hello there.']) };
  const r = buildManifest({ samplesText: '[notarealtag] Hello there.\n', voices, sources, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => e.includes('notarealtag')), 'unknown tag error must list the tag');
});

test('ERROR: a tag used twice', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['She smiled.', 'He agreed.']) };
  const r = buildManifest({ samplesText: '[happy] She smiled.\n[happy] He agreed.\n', voices, sources, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => /used twice/i.test(e) && e.includes('happy')));
});

test('ERROR: a sample with an empty sentence', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['']) };
  const r = buildManifest({ samplesText: '[happy]\n', voices, sources, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => /empty sentence/i.test(e)));
});

test('ERROR: a voice with no source folder', () => {
  const r = buildManifest({ samplesText: CLEAN_SAMPLES, voices: CLEAN_VOICES, sources: { nadine: cleanSources().nadine }, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => e.includes('nadine') === false && /no source folder/i.test(e)));
});

test('ERROR: a source folder with no voice entry', () => {
  const sources = cleanSources();
  sources.ghost = voiceSource(['She smiled.', 'He agreed.']);
  const r = buildManifest({ samplesText: CLEAN_SAMPLES, voices: CLEAN_VOICES, sources, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => /no voice entry/i.test(e) && e.includes('ghost')));
});

test('ERROR: a bad gender', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'robot' }];
  const sources = { nadine: voiceSource(['She smiled.']) };
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => /gender/i.test(e)));
});

test('ERROR: CSV data row count differs from the sample count', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['She smiled.', 'He agreed.']) }; // 2 rows, 1 sample
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => /csv/i.test(e) && /row/i.test(e)));
});

test('ERROR: audio file count differs from the CSV row count', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const src = voiceSource(['She smiled.']);
  src.audio.push({ name: 'Extra.pcm', size: 1000 });
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources: { nadine: src }, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => /audio/i.test(e) && /csv/i.test(e)));
});

test('ERROR: a CSV name with no matching audio file', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const src = voiceSource(['She smiled.']);
  src.audio = [{ name: 'Wrong.pcm', size: 1000 }];
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources: { nadine: src }, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => /no audio file/i.test(e)));
});

test('ERROR: an audio file with size 0', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const src = voiceSource(['She smiled.']);
  src.audio[0].size = 0;
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources: { nadine: src }, generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => /empty/i.test(e)));
});

test('ERROR: two voices with the same id', () => {
  const voices = [
    { id: 'nadine', label: 'Nadine', gender: 'female' },
    { id: 'nadine', label: 'Nadine 2', gender: 'female' },
  ];
  const r = buildManifest({ samplesText: CLEAN_SAMPLES, voices, sources: cleanSources(), generated: '2026-12-01' });
  assert.ok(r.errors.some((e) => /duplicate voice id/i.test(e)));
});

test('WARNING: sample count differs from the official tag count, listing missing tags', () => {
  const r = buildManifest({ samplesText: CLEAN_SAMPLES, voices: CLEAN_VOICES, sources: cleanSources(), generated: '2026-12-01' });
  assert.deepEqual(r.errors, []);
  const w = r.warnings.find((x) => /expected/i.test(x) && /missing/i.test(x));
  assert.ok(w, 'missing-tags warning expected');
  assert.ok(w.includes('58'), 'warning should state the official count 58');
  assert.ok(w.includes('missing'), 'warning should list missing tags');
});

test('WARNING: expected nameFromText differs from the CSV name (voice, row, both names)', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const src = voiceSource(['She smiled.']);
  src.csv = csvFor([{ name: 'Different-name', start: 0, end: 1000 }]);
  src.audio = [{ name: 'Different-name.pcm', size: 1000 }];
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources: { nadine: src }, generated: '2026-12-01' });
  const w = r.warnings.find((x) => /name/i.test(x) && x.includes('nadine'));
  assert.ok(w, 'name-mismatch warning expected');
  assert.ok(w.includes('Different-name') && w.includes('She-smiled'));
});

test('WARNING: a trailing -2 suffix is removed before comparing names (no warning)', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const src = voiceSource(['She smiled.']);
  src.csv = csvFor([{ name: 'She-smiled-2', start: 0, end: 1000 }]);
  src.audio = [{ name: 'She-smiled-2.pcm', size: 1000 }];
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources: { nadine: src }, generated: '2026-12-01' });
  assert.ok(!r.warnings.some((x) => /name/i.test(x) && x.includes('nadine')), 'a -2 suffix must not warn');
});

test('WARNING: a clip shorter than 500 ms or longer than 30000 ms', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const short = voiceSource(['She smiled.'], [200]);
  const r1 = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources: { nadine: short }, generated: '2026-12-01' });
  assert.ok(r1.warnings.some((x) => /ms/i.test(x) && x.includes('200')), 'short clip warning');
  const long = voiceSource(['She smiled.'], [40000]);
  const r2 = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources: { nadine: long }, generated: '2026-12-01' });
  assert.ok(r2.warnings.some((x) => /ms/i.test(x) && x.includes('40000')), 'long clip warning');
});

test('WARNING: a voice id not in the HeyGen voice list', () => {
  const voices = [{ id: 'ghost', label: 'Ghost', gender: 'other' }];
  const sources = { ghost: voiceSource(['She smiled.']) };
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources, generated: '2026-12-01' });
  assert.ok(r.warnings.some((x) => /heygen/i.test(x) && x.includes('ghost')));
});

test('slug: "deadpan, dry humor" becomes deadpan-dry-humor', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['He kept a straight face.']) };
  const r = buildManifest({ samplesText: '[deadpan, dry humor] He kept a straight face.\n', voices, sources, generated: '2026-12-01' });
  assert.deepEqual(r.errors, []);
  assert.equal(r.manifest.tags[0].id, 'deadpan-dry-humor');
  assert.equal(r.manifest.tags[0].category, 'emotion');
});

test('no input is mutated', () => {
  const samplesText = '[happy] She smiled.';
  const voices = Object.freeze([Object.freeze({ id: 'nadine', label: 'Nadine', gender: 'female' })]);
  const sources = Object.freeze({
    nadine: Object.freeze({
      audio: Object.freeze([Object.freeze({ name: 'She-smiled.pcm', size: 1000 })]),
      csv: csvFor([{ name: 'She-smiled', start: 0, end: 1000 }]),
    }),
  });
  const before = JSON.stringify({ samplesText, voices, sources });
  buildManifest({ samplesText, voices, sources, generated: '2026-12-01' });
  assert.equal(JSON.stringify({ samplesText, voices, sources }), before);
});

// ---- file-system wrapper in a temp dir ----

function makeProject() {
  const root = mkdtempSync(join(tmpdir(), 'libman-'));
  const src = join(root, 'src');
  const out = join(root, 'out');
  const samples = join(root, 'samples.txt');
  const voices = join(root, 'voices.json');
  for (const v of CLEAN_VOICES) {
    const dir = join(src, v.id);
    mkdirSync(dir, { recursive: true });
    const s = cleanSources()[v.id];
    for (const a of s.audio) writeFileSync(join(dir, a.name), Buffer.alloc(a.size, 1));
    writeFileSync(join(dir, 'cut-list.csv'), s.csv);
  }
  writeFileSync(samples, CLEAN_SAMPLES);
  writeFileSync(voices, JSON.stringify(CLEAN_VOICES));
  return { root, src, out, samples, voices };
}

test('wrapper: success run copies the right files and writes manifest.json', () => {
  const p = makeProject();
  const r = runWrapper(['--src', p.src, '--samples', p.samples, '--voices', p.voices, '--out', p.out, '--date', '2026-12-01']);
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(join(p.out, 'nadine', 'happy.pcm')), 'nadine/happy.pcm copied');
  assert.ok(existsSync(join(p.out, 'bram', 'firm.pcm')), 'bram/firm.pcm copied');
  const manifest = JSON.parse(readFileSync(join(p.out, 'manifest.json'), 'utf8'));
  assert.equal(manifest.version, 1);
  assert.equal(manifest.tags.length, 2);
  assert.ok(r.out.includes('nadine'), 'prints per voice');
});

test('wrapper: refuses a non-empty out dir without --force, writes with --force', () => {
  const p = makeProject();
  mkdirSync(p.out, { recursive: true });
  writeFileSync(join(p.out, 'keep.txt'), 'sentinel');
  const r1 = runWrapper(['--src', p.src, '--samples', p.samples, '--voices', p.voices, '--out', p.out, '--date', '2026-12-01']);
  assert.equal(r1.code, 1, 'must refuse without --force');
  assert.ok(existsSync(join(p.out, 'keep.txt')), 'sentinel untouched');
  assert.ok(!existsSync(join(p.out, 'manifest.json')), 'nothing written without --force');
  const r2 = runWrapper(['--src', p.src, '--samples', p.samples, '--voices', p.voices, '--out', p.out, '--date', '2026-12-01', '--force']);
  assert.equal(r2.code, 0, r2.out);
  assert.ok(existsSync(join(p.out, 'manifest.json')), 'manifest written with --force');
});

test('wrapper: nothing is written on error', () => {
  const p = makeProject();
  writeFileSync(p.samples, '[notarealtag] She smiled.\n');
  const r = runWrapper(['--src', p.src, '--samples', p.samples, '--voices', p.voices, '--out', p.out, '--date', '2026-12-01']);
  assert.equal(r.code, 1, 'must exit 1 on error');
  assert.ok(!existsSync(p.out) || readdirSync(p.out).length === 0, 'out dir stays empty on error');
});

test('wrapper: the source files are untouched', () => {
  const p = makeProject();
  const before = {};
  for (const v of CLEAN_VOICES) {
    const dir = join(p.src, v.id);
    for (const f of readdirSync(dir)) {
      const fp = join(dir, f);
      before[v.id + '/' + f] = statSync(fp).mtimeMs + ':' + readFileSync(fp).length;
    }
  }
  const r = runWrapper(['--src', p.src, '--samples', p.samples, '--voices', p.voices, '--out', p.out, '--date', '2026-12-01']);
  assert.equal(r.code, 0, r.out);
  for (const v of CLEAN_VOICES) {
    const dir = join(p.src, v.id);
    for (const f of readdirSync(dir)) {
      const fp = join(dir, f);
      assert.equal(before[v.id + '/' + f], statSync(fp).mtimeMs + ':' + readFileSync(fp).length, 'source unchanged ' + v.id + '/' + f);
    }
  }
});
// ---- 2.93b amendments ----

test('parser ignores markdown heading lines between samples', () => {
  const samplesText = '## Emotions\n[happy] She smiled.\n## Delivery\n[firm] He agreed.\n## Accoustic events\n## Firm\n';
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['She smiled.', 'He agreed.']) };
  const r = buildManifest({ samplesText, voices, sources, generated: '2026-12-01' });
  assert.deepEqual(r.errors, []);
  assert.equal(r.manifest.tags.length, 2);
  assert.equal(r.manifest.tags[0].sentence, 'She smiled.');
  assert.equal(r.manifest.tags[1].sentence, 'He agreed.');
});

test('nameFromText matches the real clip names (apostrophes, six words)', () => {
  assert.equal(nameFromText('I, I think the signal is'), 'I-I-think-the-signal-is');
  assert.equal(nameFromText('The distant lights of the abandoned station'), 'The-distant-lights-of-the-abandoned');
});

test('manifest uses the duration_ms column and the .mp3 extension', () => {
  const voices = [{ id: 'vincent', label: 'Vincent', gender: 'male' }];
  const src = voiceSource(['I, I think the signal is'], [7779.313], 'mp3');
  const r = buildManifest({ samplesText: '[hmm] I, I think the signal is\n', voices, sources: { vincent: src }, generated: '2026-12-01' });
  assert.deepEqual(r.errors, []);
  assert.equal(r.manifest.tags[0].durationMs.vincent, 7779);
  assert.equal(r.manifest.tags[0].files.vincent, 'vincent/hmm.mp3');
});

test('notes attach to a tag (trimmed) and appear in the manifest', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['She smiled.']) };
  const notes = { happy: '  a short note  ' };
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources, generated: '2026-12-01', notes });
  assert.deepEqual(r.errors, []);
  assert.equal(r.manifest.tags[0].note, 'a short note');
});

test('notes: absent notes add no note field', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['She smiled.']) };
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources, generated: '2026-12-01' });
  assert.ok(!('note' in r.manifest.tags[0]), 'no note field when notes are absent');
});

test('notes: a slug matching no tag is a warning', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['She smiled.']) };
  const notes = { nonexistent: 'hello' };
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources, generated: '2026-12-01', notes });
  assert.ok(r.warnings.some((w) => /note/i.test(w) && w.includes('nonexistent')), 'unmatched note slug warns');
});

test('notes: a note longer than 120 characters is an error', () => {
  const voices = [{ id: 'nadine', label: 'Nadine', gender: 'female' }];
  const sources = { nadine: voiceSource(['She smiled.']) };
  const notes = { happy: 'x'.repeat(121) };
  const r = buildManifest({ samplesText: '[happy] She smiled.\n', voices, sources, generated: '2026-12-01', notes });
  assert.ok(r.errors.some((e) => /note/i.test(e) && /120/.test(e)), 'long note errors');
});

test('wrapper: reads only listed voice folders and ignores other entries', () => {
  const p = makeProject();
  // a stray file and a stray folder that must be ignored
  writeFileSync(join(p.src, 'vincent.zip'), 'zip');
  const extra = join(p.src, 'extra');
  mkdirSync(extra, { recursive: true });
  writeFileSync(join(extra, 'cut-list.csv'), 'garbage');
  const r = runWrapper(['--src', p.src, '--samples', p.samples, '--voices', p.voices, '--out', p.out, '--date', '2026-12-01']);
  assert.equal(r.code, 0, r.out);
  assert.ok(!r.out.includes('extra'), 'stray folder ignored');
  assert.ok(existsSync(join(p.out, 'nadine', 'happy.pcm')));
});

test('wrapper: a missing folder for a listed voice is an error', () => {
  const p = makeProject();
  const voices = JSON.parse(readFileSync(p.voices, 'utf8'));
  voices.push({ id: 'ghost', label: 'Ghost', gender: 'other' });
  writeFileSync(p.voices, JSON.stringify(voices));
  const r = runWrapper(['--src', p.src, '--samples', p.samples, '--voices', p.voices, '--out', p.out, '--date', '2026-12-01']);
  assert.equal(r.code, 1, 'missing folder must error');
  assert.ok(/ghost/.test(r.out), 'error names the missing voice');
});

test('wrapper: --notes writes the note into manifest.json', () => {
  const p = makeProject();
  const notes = join(p.root, 'notes.json');
  writeFileSync(notes, JSON.stringify({ happy: 'bright and warm' }));
  const r = runWrapper(['--src', p.src, '--samples', p.samples, '--voices', p.voices, '--notes', notes, '--out', p.out, '--date', '2026-12-01']);
  assert.equal(r.code, 0, r.out);
  const manifest = JSON.parse(readFileSync(join(p.out, 'manifest.json'), 'utf8'));
  assert.equal(manifest.tags[0].note, 'bright and warm');
});
