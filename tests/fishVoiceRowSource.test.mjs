import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

function sliceHandler(name) {
  const startMarker = 'const ' + name + ' = ';
  const start = src.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing ' + startMarker);
  const bodyStart = src.indexOf('{', start) + 1;
  let depth = 1;
  let i = bodyStart;
  while (i < src.length && depth > 0) {
    const ch = src[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    i += 1;
  }
  assert.equal(depth, 0, 'unbalanced braces in ' + name);
  return src.slice(start, i);
}

test('the Fish voice row has the Random label exactly once', () => {
  assert.equal((src.match(/Random \(chunk\)/g) || []).length, 1);
});

test('the old Random label is gone', () => {
  assert.equal((src.match(/Random \(may change between chunks\)/g) || []).length, 0);
});

test('the Fish voice row has the Custom ID... option exactly once', () => {
  assert.equal((src.match(/Custom ID\.\.\./g) || []).length, 1);
});

test('the custom input placeholder is Paste a voice ID', () => {
  assert.equal((src.match(/placeholder="Paste a voice ID"/g) || []).length, 1);
});

test('the custom input is rendered only in custom mode', () => {
  const start = src.indexOf('className="settings-row voice-row"');
  assert.notEqual(start, -1, 'the voice row must exist');
  const row = src.slice(start, src.indexOf('</section>', start));
  const tags = [...row.matchAll(/<(?:input|select)\b/g)].map((m) => m.index);
  const parts = tags.map((s, i) => row.slice(s, i + 1 < tags.length ? tags[i + 1] : row.length));
  const custom = parts.findIndex((t) => t.includes('<input') && t.includes('voice-custom'));
  assert.ok(custom > 0, 'the custom input must sit in the row markup');
  assert.ok(parts[custom - 1].includes('voiceIsCustom ?'), 'the custom input must be gated on voiceIsCustom');
  assert.ok(!parts.some((t) => t.includes('voice-placeholder')), 'the hidden placeholder slot must be gone');
});

test('choosing Custom ID only switches mode and keeps the stored value', () => {
  const body = sliceHandler('handleVoiceSelect');
  assert.ok(body.includes("value === '__custom__'"), 'the custom option must be recognised');
  assert.ok(body.includes('setVoiceCustom(true)'), 'the custom option must switch mode on');
  assert.ok(body.includes('setVoiceCustom(false)'), 'the other options must switch mode off');
  assert.ok(body.includes('setVoiceInput(value)'), 'the other options must store their value');
  assert.ok(!body.includes("setVoiceInput('')"), 'the custom option must not clear the stored value');
});

test('the plain-name provider (HeyGen) keeps a select, not a text input', () => {
  const start = src.indexOf('className="settings-row voice-row"');
  assert.notEqual(start, -1, 'the voice row must exist');
  const row = src.slice(start, src.indexOf('</section>', start));
  const plain = row.indexOf('plainVoices.length ?');
  assert.ok(plain > 0, 'the plain-name branch must exist');
  const branch = row.slice(plain, row.indexOf(') : (', plain));
  assert.ok(/<select[^>]*value=\{voiceInput\}/.test(branch), 'the plain-name branch must render a select bound to voiceInput');
  assert.ok(!branch.includes('<input'), 'the plain-name branch must not render a text input');
});

test('the reader header shows voiceLabel, not the raw id', () => {
  const line = src.split('\n').find((l) => l.includes('className="now"'));
  assert.ok(line && line.includes('voiceLabel(provider, settings.voice)'), 'the reader header must render voiceLabel(provider, settings.voice)');
  assert.ok(!line.includes('settings.voice ||'), 'the reader header must not fall back to the raw stored value');
});

test('App.css has the nowrap rule for the voice label', () => {
  assert.ok(/\.drawer \.voice-row \.row-label \{ white-space: nowrap; \}/.test(css));
});

test('App.css has the line-2 rule for the custom input', () => {
  assert.ok(/\.drawer \.voice-row \.voice-custom \{ flex: 1 0 100%; width: auto; min-width: 0; \}/.test(css));
});