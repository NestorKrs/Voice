import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the Fish voice row has the Random label exactly once', () => {
  assert.equal((src.match(/Random \(chunk\)/g) || []).length, 1);
});

test('the old Random label is gone', () => {
  assert.equal((src.match(/Random \(may change between chunks\)/g) || []).length, 0);
});

test('the Fish voice row has the Custom ID... option exactly once', () => {
  assert.equal((src.match(/Custom ID\.\.\./g) || []).length, 1);
});

test('the disabled custom input states its reason in the placeholder and the title', () => {
  assert.equal((src.match(/Choose Custom ID to type an ID\./g) || []).length, 2);
});

test('the custom input is rendered unconditionally in the voice row', () => {
  const start = src.indexOf('className="settings-row voice-row"');
  assert.notEqual(start, -1, 'the voice row must exist');
  const end = src.indexOf('</section>', start);
  const row = src.slice(start, end);
  const starts = [...row.matchAll(/<(?:input|select|span)\b/g)].map((m) => m.index);
  const controlTags = starts.map((s, i) => row.slice(s, i + 1 < starts.length ? starts[i + 1] : row.length));
  assert.ok(controlTags.some((t) => t.includes('<input') && t.includes('className="short-input voice-custom"')), 'the custom input must sit in the row markup');
  const branch = controlTags.findIndex((t) => t.includes('voice-select'));
  const custom = controlTags.findIndex((t) => t.includes('voice-custom') && t.includes('placeholder={voiceIsCustom'));
  assert.ok(branch !== -1 && custom > branch, 'the custom input must not sit in the branch before the select (the namedVoices conditional)');
});

test('the hidden placeholder slot exists with aria-hidden', () => {
  assert.equal((src.match(/voice-placeholder[^>]*aria-hidden="true"/g) || []).length, 1);
});

test('App.css has the nowrap rule for the voice label', () => {
  assert.ok(/\.drawer \.voice-row \.row-label \{ white-space: nowrap; \}/.test(css));
});

test('App.css has the line-2 rule for the custom input', () => {
  assert.ok(/\.drawer \.voice-row \.voice-custom \{ flex: 1 0 100%; width: auto; min-width: 0; \}/.test(css));
});