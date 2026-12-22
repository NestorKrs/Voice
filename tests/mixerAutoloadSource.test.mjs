import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

// The auto-load effect must select the pushed voice when one is set, otherwise
// the preferred part, and must not load twice.
test('auto-load effect selects the pushed voice or the preferred part when none is selected', () => {
  const start = source.indexOf("const valid = scope && scope !== 'all'");
  assert.ok(start > -1, 'auto-load effect reads the valid scope or the preferred part');
  const guard = source.lastIndexOf('autoScopeRef.current !== null', start);
  assert.ok(guard > -1 && start - guard < 120, 'guards against loading twice');
  const end = source.indexOf('}, [scopeOptions]);', start);
  assert.ok(end > start, 'effect closes with [scopeOptions] dependency');
  const body = source.slice(start, end);
  assert.match(body, /const first = valid \? scope : preferredPart\(scopeOptions\);/, 'falls back to the preferred part');
  assert.match(body, /if \(!first\) return undefined;/, 'waits until a scope exists');
  assert.match(body, /applyScope\(first\);/, 'selects the first scope');
});

// The loader must be called by the auto-load effect.
test('auto-load effect calls the voice loader', () => {
  const start = source.indexOf("const valid = scope && scope !== 'all'");
  const end = source.indexOf('}, [scopeOptions]);', start);
  const body = source.slice(start, end);
  assert.match(body, /loadVoiceInto\(first\);/, 'loads the selected or preferred scope');
});

// The select value is bound to the selected scope, not a free local.
test('scope buttons value is bound to the selected scope at the bottom row', () => {
  const tag = source.indexOf('<ChunkStrip options={scopeOptions}');
  assert.ok(tag > -1, 'part buttons exist');
  const open = source.indexOf('>', tag);
  const attrs = source.slice(tag, open);
  assert.match(attrs, /value=\{scope\}/, 'buttons value bound to scope state');
  assert.match(attrs, /onSelect=\{handleScopeChange\}/, 'click updates scope');
  assert.ok(source.indexOf('<ChunkStrip options={scopeOptions}') > source.indexOf('className="mixer-part-row"'), 'the buttons sit inside the bottom row wrapper');
});