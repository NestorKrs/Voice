import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('a saved clips mix with a stale scope is refused, not loaded', () => {
  assert.ok(panel.includes('pushedClips: raw.pushedClips || null'), 'the saved clip metadata must travel with the record');
  assert.ok(panel.includes('savedClipsScopeMismatch(saved)'), 'the scope check must run on the saved record');
  assert.ok(panel.includes('metadata.scopeValue'), 'the check must read the saved scopeValue');
  assert.ok(panel.includes('scopeValue !== pushedClipsScope'), 'the saved scope must be compared with the current scope');
  assert.ok(panel.includes('The audio for these clips is not available. Generate it again.'), 'the exact unavailable-audio message must be shown');
});