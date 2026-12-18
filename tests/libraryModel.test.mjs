import test from 'node:test';
import assert from 'node:assert/strict';
import { parseManifest, voicesFor, tagsFor, sampleUrl, formatInsert, normalizeLibraryPrefs, libraryRoot, resolveVoiceId, rowState, withLibraryRoot } from '../src/libraryModel.js';
import { formatTag } from '../src/directives.js';
import { TAG_CATEGORIES } from '../src/deliveryTags.js';

const MANIFEST = {
  version: 1,
  provider: 'heygen/heygen-voice-1-turbo:free',
  generated: '2026-12-01',
  voices: [
    { id: 'nadine', label: 'Nadine', gender: 'female', clips: 2 },
    { id: 'bram', label: 'Bram', gender: 'male', clips: 2 },
    { id: 'sage', label: 'Sage', gender: 'other', clips: 1 },
  ],
  tags: [
    { id: 'happy', category: 'emotion', tag: 'happy', sentence: 'She smiled.', files: { nadine: 'nadine/happy.mp3', bram: 'bram/happy.mp3' }, durationMs: { nadine: 1000, bram: 1000 } },
    { id: 'firm', category: 'tone', tag: 'firm', sentence: 'He agreed.', files: { nadine: 'nadine/firm.mp3' }, durationMs: { nadine: 1000 } },
  ],
};

test('parseManifest accepts a valid manifest', () => {
  const r = parseManifest(MANIFEST);
  assert.equal(r.ok, true);
  assert.equal(r.manifest.version, 1);
  assert.equal(r.manifest.tags.length, 2);
  assert.equal(r.manifest.voices.length, 3);
});

test('parseManifest rejects a non-object and bad JSON', () => {
  assert.equal(parseManifest(null).ok, false);
  assert.equal(parseManifest(42).ok, false);
  const bad = parseManifest('{not json');
  assert.equal(bad.ok, false);
  assert.ok(typeof bad.reason === 'string' && bad.reason.length > 0);
});

test('parseManifest rejects a wrong version', () => {
  const r = parseManifest({ ...MANIFEST, version: 2 });
  assert.equal(r.ok, false);
});

test('parseManifest drops a tag with an unknown category id and counts it', () => {
  const m = { ...MANIFEST, tags: [...MANIFEST.tags, { id: 'x', category: 'Emotion', tag: 'x', sentence: 's', files: { nadine: 'nadine/x.mp3' }, durationMs: {} }] };
  const r = parseManifest(m);
  assert.equal(r.ok, true);
  assert.equal(r.manifest.tags.length, 2, 'the unknown-category tag is dropped');
  assert.ok(r.warnings.some((w) => /category/i.test(w)), 'a warning counts the drop');
});

test('parseManifest drops a tag with no files and counts it', () => {
  const m = { ...MANIFEST, tags: [...MANIFEST.tags, { id: 'y', category: 'tone', tag: 'y', sentence: 's', files: {}, durationMs: {} }] };
  const r = parseManifest(m);
  assert.equal(r.manifest.tags.length, 2);
  assert.ok(r.warnings.length >= 1);
});

test('voicesFor filters by gender; other shows only under all', () => {
  const m = parseManifest(MANIFEST).manifest;
  assert.equal(voicesFor(m, 'all').length, 3);
  assert.deepEqual(voicesFor(m, 'male').map((v) => v.id), ['bram']);
  assert.deepEqual(voicesFor(m, 'female').map((v) => v.id), ['nadine']);
});

test('tagsFor filters by category, voice file and query', () => {
  const m = parseManifest(MANIFEST).manifest;
  assert.deepEqual(tagsFor(m, { category: 'all', voiceId: 'nadine' }).map((t) => t.id), ['happy', 'firm']);
  assert.deepEqual(tagsFor(m, { category: 'emotion', voiceId: 'nadine' }).map((t) => t.id), ['happy']);
  assert.deepEqual(tagsFor(m, { category: 'all', voiceId: 'bram' }).map((t) => t.id), ['happy']);
  assert.deepEqual(tagsFor(m, { category: 'all', voiceId: 'nadine', query: 'tone' }).map((t) => t.id), ['firm']);
  assert.deepEqual(tagsFor(m, { category: 'all', voiceId: 'nadine', query: 'happy' }).map((t) => t.id), ['happy']);
  assert.deepEqual(tagsFor(m, { category: 'all', voiceId: 'nadine', query: 'smil' }).map((t) => t.id), []);
});

test('sampleUrl joins safely (no double slash) and rejects .. and absolute paths', () => {
  const m = parseManifest(MANIFEST).manifest;
  assert.equal(sampleUrl('http://x/app/', m, 'happy', 'nadine'), 'http://x/app/nadine/happy.mp3');
  assert.equal(sampleUrl('http://x/app', m, 'happy', 'nadine'), 'http://x/app/nadine/happy.mp3');
  assert.equal(sampleUrl('http://x//app//', m, 'happy', 'nadine'), 'http://x/app/nadine/happy.mp3');
  const evil = { ...m, tags: [{ id: 'e', category: 'tone', tag: 'e', sentence: 's', files: { nadine: '../evil.mp3' }, durationMs: {} }] };
  assert.equal(sampleUrl('http://x/app/', evil, 'e', 'nadine'), '');
  const abs = { ...m, tags: [{ id: 'a', category: 'tone', tag: 'a', sentence: 's', files: { nadine: '/abs.mp3' }, durationMs: {} }] };
  assert.equal(sampleUrl('http://x/app/', abs, 'a', 'nadine'), '');
});

test('formatInsert matches the slash menu formatTag for the same tag', () => {
  for (const c of TAG_CATEGORIES) {
    for (const t of c.tags) {
      assert.equal(formatInsert(t), formatTag(t));
    }
  }
  assert.equal(formatInsert('happy'), '[happy]');
});

test('normalizeLibraryPrefs defaults and bad values', () => {
  assert.deepEqual(normalizeLibraryPrefs(null), { voiceId: '', gender: 'all', category: 'all' });
  assert.deepEqual(normalizeLibraryPrefs({ gender: 'robot', category: 'nope', voiceId: 5 }), { voiceId: '', gender: 'all', category: 'all' });
  assert.deepEqual(normalizeLibraryPrefs({ gender: 'male', category: 'tone', voiceId: 'bram' }), { voiceId: 'bram', gender: 'male', category: 'tone' });
});

test('libraryRoot default (no override) from baseUrl and origin', () => {
  // dev: baseUrl "/" on origin "http://localhost:5180"
  const r1 = libraryRoot({ baseUrl: '/', origin: 'http://localhost:5180' });
  assert.equal(r1.ok, true);
  assert.equal(r1.root, 'http://localhost:5180/library/');
  // build: baseUrl "/voice/app/" on origin "https://example.com"
  const r2 = libraryRoot({ baseUrl: '/voice/app/', origin: 'https://example.com' });
  assert.equal(r2.ok, true);
  assert.equal(r2.root, 'https://example.com/voice/app/library/');
  // baseUrl without trailing slash
  const r3 = libraryRoot({ baseUrl: '/voice/app', origin: 'https://example.com' });
  assert.equal(r3.ok, true);
  assert.equal(r3.root, 'https://example.com/voice/app/library/');
});

test('libraryRoot with override path starting with /', () => {
  const r = libraryRoot({ baseUrl: '/', origin: 'http://localhost:5180', override: '/media/lib' });
  assert.equal(r.ok, true);
  assert.equal(r.root, 'http://localhost:5180/media/lib/');
});

test('libraryRoot with override absolute https URL', () => {
  const r = libraryRoot({ baseUrl: '/', origin: 'https://example.com', override: 'https://thefivefigures.com/voice/library' });
  assert.equal(r.ok, true);
  assert.equal(r.root, 'https://thefivefigures.com/voice/library/');
});

test('libraryRoot rejects credentials, non-http(s) schemes, and mixed content', () => {
  // credentials in URL
  assert.deepEqual(libraryRoot({ baseUrl: '/', origin: 'https://example.com', override: 'https://user:pass@example.com/lib' }), { ok: false, reason: 'Library root must not contain credentials.' });
  // javascript: scheme
  assert.deepEqual(libraryRoot({ baseUrl: '/', origin: 'https://example.com', override: 'javascript:alert(1)' }), { ok: false, reason: 'Library root must use http or https.' });
  // data: scheme
  assert.deepEqual(libraryRoot({ baseUrl: '/', origin: 'https://example.com', override: 'data:text/plain,hello' }), { ok: false, reason: 'Library root must use http or https.' });
  // ftp: scheme
  assert.deepEqual(libraryRoot({ baseUrl: '/', origin: 'https://example.com', override: 'ftp://example.com/lib' }), { ok: false, reason: 'Library root must use http or https.' });
  // http on https origin (mixed content)
  assert.deepEqual(libraryRoot({ baseUrl: '/', origin: 'https://example.com', override: 'http://example.com/lib' }), { ok: false, reason: 'Mixed content: use https.' });
  // http override on http origin is allowed
  const r = libraryRoot({ baseUrl: '/', origin: 'http://example.com', override: 'http://example.com/lib' });
  assert.equal(r.ok, true);
  assert.equal(r.root, 'http://example.com/lib/');
});

test('sampleUrl uses root parameter and rejects .. and absolute paths', () => {
  const m = parseManifest(MANIFEST).manifest;
  // root with trailing slash (full URL)
  assert.equal(sampleUrl('http://localhost:5180/library/', m, 'happy', 'nadine'), 'http://localhost:5180/library/nadine/happy.mp3');
  assert.equal(sampleUrl('https://example.com/voice/library/', m, 'happy', 'nadine'), 'https://example.com/voice/library/nadine/happy.mp3');
  assert.equal(sampleUrl('https://cdn.example.com/lib/', m, 'happy', 'nadine'), 'https://cdn.example.com/lib/nadine/happy.mp3');
  // root without trailing slash (should be normalized by caller)
  assert.equal(sampleUrl('http://localhost:5180/library', m, 'happy', 'nadine'), 'http://localhost:5180/library/nadine/happy.mp3');
  // .. and absolute still rejected
  const evil = { ...m, tags: [{ id: 'e', category: 'tone', tag: 'e', sentence: 's', files: { nadine: '../evil.mp3' }, durationMs: {} }] };
  assert.equal(sampleUrl('http://localhost:5180/library/', evil, 'e', 'nadine'), '');
  const abs = { ...m, tags: [{ id: 'a', category: 'tone', tag: 'a', sentence: 's', files: { nadine: '/abs.mp3' }, durationMs: {} }] };
  assert.equal(sampleUrl('http://localhost:5180/library/', abs, 'a', 'nadine'), '');
  // missing file returns ''
  assert.equal(sampleUrl('http://localhost:5180/library/', m, 'happy', 'missing'), '');
  assert.equal(sampleUrl('http://localhost:5180/library/', m, 'missing-tag', 'nadine'), '');
});

test('normalizeLibraryPrefs keeps a valid root, drops a bad one, loads old prefs', () => {
  // valid root (path starting with /)
  const p1 = normalizeLibraryPrefs({ gender: 'all', category: 'all', voiceId: '', root: '/media/lib' });
  assert.equal(p1.root, '/media/lib/');
  // valid root (absolute https URL)
  const p2 = normalizeLibraryPrefs({ gender: 'all', category: 'all', voiceId: '', root: 'https://cdn.example.com/lib' });
  assert.equal(p2.root, 'https://cdn.example.com/lib/');
  // invalid root is dropped (property omitted)
  const p3 = normalizeLibraryPrefs({ gender: 'all', category: 'all', voiceId: '', root: 'javascript:bad' });
  assert.equal('root' in p3, false);
  const p4 = normalizeLibraryPrefs({ gender: 'all', category: 'all', voiceId: '', root: 'http://mixed.com/lib' });
  // note: normalizeLibraryPrefs doesn't know the origin, so it accepts http roots
  // validation against origin happens in libraryRoot
  assert.equal(p4.root, 'http://mixed.com/lib/');
  // old prefs without root still load (property omitted)
  const p5 = normalizeLibraryPrefs({ gender: 'male', category: 'tone', voiceId: 'bram' });
  assert.deepEqual(p5, { voiceId: 'bram', gender: 'male', category: 'tone' });
  assert.equal('root' in p5, false);
});

// Real-shaped manifest fixture for resolveVoiceId and rowState tests
const REAL_MANIFEST = {
  version: 1,
  provider: 'heygen/heygen-voice-1-turbo:free',
  generated: '2026-12-02',
  voices: [
    { id: 'vincent', label: 'Vincent', gender: 'male', clips: 2 },
    { id: 'noelle', label: 'Noelle', gender: 'female', clips: 2 },
  ],
  tags: [
    { id: 'happy', category: 'emotion', tag: 'happy', sentence: 'She smiled.', files: { vincent: 'vincent/happy.mp3', noelle: 'noelle/happy.mp3' }, durationMs: { vincent: 6716, noelle: 6500 } },
    { id: 'sad', category: 'emotion', tag: 'sad', sentence: 'She cried.', files: { vincent: 'vincent/sad.mp3', noelle: 'noelle/sad.mp3' }, durationMs: { vincent: 5000, noelle: 5200 } },
    { id: 'whispers', category: 'delivery', tag: 'whispers', sentence: 'He whispered.', files: { vincent: 'vincent/whispers.mp3' }, durationMs: { vincent: 3000 } },
    { id: 'firm', category: 'tone', tag: 'firm', sentence: 'He agreed.', files: { noelle: 'noelle/firm.mp3' }, durationMs: { noelle: 4000 } },
  ],
};

const PARSED_REAL = parseManifest(REAL_MANIFEST).manifest;

test('resolveVoiceId returns prefs.voiceId when it is a visible voice under prefs.gender', () => {
  // voiceId matches a voice in manifest and gender filter
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: 'vincent', gender: 'male', category: 'all' }), 'vincent');
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: 'noelle', gender: 'female', category: 'all' }), 'noelle');
  // gender 'all' shows all voices
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: 'vincent', gender: 'all', category: 'all' }), 'vincent');
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: 'noelle', gender: 'all', category: 'all' }), 'noelle');
});

test('resolveVoiceId falls back to first visible voice when prefs.voiceId is empty or not visible', () => {
  // empty voiceId -> first voice for gender
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: '', gender: 'male', category: 'all' }), 'vincent');
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: '', gender: 'female', category: 'all' }), 'noelle');
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: '', gender: 'all', category: 'all' }), 'vincent'); // first in manifest
  // voiceId not in manifest -> first visible
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: 'ghost', gender: 'male', category: 'all' }), 'vincent');
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: 'ghost', gender: 'female', category: 'all' }), 'noelle');
  // voiceId exists but hidden by gender filter -> first visible for that gender
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: 'vincent', gender: 'female', category: 'all' }), 'noelle');
  assert.equal(resolveVoiceId(PARSED_REAL, { voiceId: 'noelle', gender: 'male', category: 'all' }), 'vincent');
});

test('resolveVoiceId returns empty string only when manifest has no voices for the gender', () => {
  const emptyVoices = { ...PARSED_REAL, voices: [] };
  assert.equal(resolveVoiceId(emptyVoices, { voiceId: '', gender: 'all', category: 'all' }), '');
  const maleOnly = { ...PARSED_REAL, voices: [{ id: 'vincent', label: 'Vincent', gender: 'male', clips: 2 }] };
  assert.equal(resolveVoiceId(maleOnly, { voiceId: '', gender: 'female', category: 'all' }), '');
});

test('rowState returns correct play/insert disabled state and reasons', () => {
  const tagWithFile = PARSED_REAL.tags.find(t => t.id === 'happy'); // has both voices
  const tagWithoutFile = PARSED_REAL.tags.find(t => t.id === 'whispers'); // only vincent
  const root = 'http://localhost:5180/library/';

  // voiceId has file for tag -> play enabled
  let rs = rowState({ tag: tagWithFile, voiceId: 'vincent', root, playing: false, reading: false });
  assert.equal(rs.playDisabled, false);
  assert.equal(rs.playReason, '');
  assert.equal(rs.insertDisabled, false);
  assert.equal(rs.insertReason, '');

  // voiceId has no file for tag -> play disabled with exact reason
  rs = rowState({ tag: tagWithoutFile, voiceId: 'noelle', root, playing: false, reading: false });
  assert.equal(rs.playDisabled, true);
  assert.equal(rs.playReason, 'No sample for this voice.');
  assert.equal(rs.insertDisabled, false);
  assert.equal(rs.insertReason, '');

  // empty voiceId -> play disabled with exact reason
  rs = rowState({ tag: tagWithFile, voiceId: '', root, playing: false, reading: false });
  assert.equal(rs.playDisabled, true);
  assert.equal(rs.playReason, 'Choose a voice.');
  assert.equal(rs.insertDisabled, false);
  assert.equal(rs.insertReason, '');

  // reading=true never disables Play, always disables Insert
  rs = rowState({ tag: tagWithFile, voiceId: 'vincent', root, playing: false, reading: true });
  assert.equal(rs.playDisabled, false, 'reading must not disable Play');
  assert.equal(rs.insertDisabled, true);
  assert.equal(rs.insertReason, 'Stop playback to edit the text.');

  // playing another sample does not disable Play (switching samples is allowed)
  rs = rowState({ tag: tagWithFile, voiceId: 'vincent', root, playing: true, reading: false });
  assert.equal(rs.playDisabled, false, 'playing another sample must not disable Play');
  assert.equal(rs.insertDisabled, false);
});

test('normalizeLibraryPrefs never discards valid voiceId/gender/category because root is invalid', () => {
  const p = normalizeLibraryPrefs({ voiceId: 'vincent', gender: 'male', category: 'emotion', root: 'javascript:bad' });
  assert.equal(p.voiceId, 'vincent');
  assert.equal(p.gender, 'male');
  assert.equal(p.category, 'emotion');
  assert.equal('root' in p, false);
});

test('withLibraryRoot replaces the root and keeps every other pref', () => {
  const raw = JSON.stringify({ voiceId: 'bram', gender: 'male', category: 'tone', root: '/old/lib' });
  const next = JSON.parse(withLibraryRoot(raw, 'https://cdn.example.com/new/'));
  assert.deepEqual(next, { voiceId: 'bram', gender: 'male', category: 'tone', root: 'https://cdn.example.com/new/' });
});

test('withLibraryRoot removes the root for a null or empty value', () => {
  const raw = JSON.stringify({ voiceId: 'bram', gender: 'male', category: 'tone', root: '/old/lib' });
  assert.equal('root' in JSON.parse(withLibraryRoot(raw, null)), false);
  assert.equal('root' in JSON.parse(withLibraryRoot(raw, '')), false);
  assert.equal('root' in JSON.parse(withLibraryRoot(raw, '   ')), false);
});

test('withLibraryRoot never throws on a corrupt or null raw value and writes the defaults', () => {
  assert.deepEqual(JSON.parse(withLibraryRoot('{not json', '/lib')), { voiceId: '', gender: 'all', category: 'all', root: '/lib' });
  assert.deepEqual(JSON.parse(withLibraryRoot(null, null)), { voiceId: '', gender: 'all', category: 'all' });
  assert.deepEqual(JSON.parse(withLibraryRoot(undefined, '')), { voiceId: '', gender: 'all', category: 'all' });
});
