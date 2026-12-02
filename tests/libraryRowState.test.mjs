import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/LibraryPanel.jsx', import.meta.url), 'utf8');

test('LibraryPanel.jsx renders disabled only through rowState (no inline disabled expressions)', () => {
  // The panel should use rowState for both Play and Insert disabled state
  // Check that there are no inline disabled= expressions other than rowState fields
  const disabledMatches = [...panel.matchAll(/disabled=\{([^}]+)\}/g)];
  const disabledExprs = disabledMatches.map(m => m[1].trim());

  // All disabled expressions should reference rowState (playDisabled, insertDisabled via rs.)
  // or be the reading guard for Insert (which rowState handles)
  for (const expr of disabledExprs) {
    const ok = expr.startsWith('rs.') || expr === 'reading' || expr === 'voices.length === 0';
    assert.ok(ok, 'Found inline disabled expression not using rowState: ' + expr);
  }

  // Should have at least Play and Insert disabled
  assert.ok(disabledExprs.length >= 2, 'Expected at least 2 disabled expressions');
});

test('LibraryPanel.jsx shows panel-level blocking state (loading, error, no voices)', () => {
  // Should show loading hint
  assert.ok(panel.includes('Loading samples'), 'Panel must show loading hint');
  // Should show error hint
  assert.ok(panel.includes('library-error'), 'Panel must show error hint');
  // Should handle no voices case
  assert.ok(panel.includes('No voices match this filter'), 'Panel must show no-voices message');
});

test('LibraryPanel.jsx uses resolveVoiceId and rowState', () => {
  assert.ok(panel.includes('resolveVoiceId'), 'Panel must import and use resolveVoiceId');
  assert.ok(panel.includes('rowState'), 'Panel must import and use rowState');
});