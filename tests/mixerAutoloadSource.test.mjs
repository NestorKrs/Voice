import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

// The auto-load effect must select a ready scope (the pushed voice when one
// is set), otherwise the preferred ready part, and must load once per ready
// signature so a scope that is not ready yet retries when it becomes ready.
test('auto-load effect selects the pushed voice or the preferred part when none is selected', () => {
  const start = source.indexOf('const readySig = scopeOptions');
  assert.ok(start > -1, 'auto-load effect builds the ready signature');
  const guard = source.indexOf('attemptedScopeRef.current === readySig', start);
  assert.ok(guard > -1 && start - guard < 400, 'guards against loading twice for one ready signature');
  const end = source.indexOf("}, [readySig, scope, scopeOptions, restoredSnapshot, voiceInfo]);", start);
  assert.ok(end > start, 'effect closes with the ready-signature dependency list');
  const body = source.slice(start, end);
  assert.match(body, /const onScope = scopeOptions\.find\(/, 'prefers the selected scope when it is ready');
  assert.match(body, /const first = onScope \? scope : preferredPart\(scopeOptions\);/, 'falls back to the preferred part');
  assert.match(body, /if \(!first\) return undefined;/, 'waits until a scope exists');
  assert.match(body, /if \(scope !== first\) applyScope\(first\);/, 'selects the first scope');
  assert.match(body, /if \(restoredSnapshot && restoredSnapshot\.voiceInfo\) return undefined;/, 'does not reload a restored voice');
});

// The loader must be called by the auto-load effect, once per ready signature.
test('auto-load effect calls the voice loader', () => {
  const start = source.indexOf('const readySig = scopeOptions');
  const end = source.indexOf("}, [readySig, scope, scopeOptions, restoredSnapshot, voiceInfo]);", start);
  const body = source.slice(start, end);
  assert.match(body, /loadVoiceInto\(first\);/, 'loads the selected or preferred scope');
  assert.match(body, /attemptedScopeRef\.current = readySig;/, 'marks the ready signature as tried');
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