import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = readFileSync(fileURLToPath(new URL('../src/MixerPanel.jsx', import.meta.url)), 'utf8');

// The auto-load effect must select the pushed voice when one is set, otherwise
// scopeOptions[0], and must not load twice.
test('auto-load effect selects the pushed voice or scopeOptions[0] when none is selected', () => {
  const start = source.indexOf('const first = scope || scopeOptions[0]?.value');
  assert.ok(start > -1, 'auto-load effect reads the selected voice or scopeOptions[0]');
  const guard = source.lastIndexOf('autoScopeRef.current !== null', start);
  assert.ok(guard > -1 && start - guard < 120, 'guards against loading twice');
  const end = source.indexOf('}, [scopeOptions]);', start);
  assert.ok(end > start, 'effect closes with [scopeOptions] dependency');
  const body = source.slice(start, end);
  assert.match(body, /const first = scope \|\| scopeOptions\[0\]\?\.value \|\| '';/, 'falls back to the first scope');
  assert.match(body, /if \(!first\) return undefined;/, 'waits until a scope exists');
  assert.match(body, /setScope\(first\);/, 'selects the first scope');
});

// The loader must be called by the auto-load effect.
test('auto-load effect calls the voice loader', () => {
  const start = source.indexOf('const first = scope || scopeOptions[0]?.value');
  const end = source.indexOf('}, [scopeOptions]);', start);
  const body = source.slice(start, end);
  assert.match(body, /loadVoiceInto\(first\);/, 'loads the selected or first scope');
});

// The select value is bound to the selected scope, not a free local.
test('scope select value is bound to the selected scope', () => {
  const tag = source.indexOf('<select className="editor-scope-select"');
  assert.ok(tag > -1, 'scope select exists');
  const open = source.indexOf('</select>', tag);
  const attrs = source.slice(tag, open);
  assert.match(attrs, /value=\{scope\}/, 'select value bound to scope state');
  assert.match(attrs, /onChange=\{\(e\) => onScopeChange\(e\.target\.value\)\}/, 'change updates scope');
});