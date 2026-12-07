import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const portalStart = panel.indexOf('{headSlot ? createPortal(');
const portalEnd = panel.indexOf('</>, headSlot) : null}');
const portal = panel.slice(portalStart, portalEnd);

test('the Choose File label is exact and the old label is gone', () => {
  assert.ok(panel.includes('>Choose File</button>'), 'expected the Choose File button');
  assert.equal(panel.includes('Choose File Only'), false, 'Choose File Only must be gone');
  assert.equal(panel.includes('Choose music file'), false, 'Choose music file must be gone');
});

test('the source select sits in the same portal as Choose File and before it', () => {
  const selectAt = portal.indexOf('aria-label="Voice source"');
  const chooseAt = portal.indexOf('>Choose File</button>');
  assert.ok(selectAt > -1, 'the source select must be in the head portal');
  assert.ok(chooseAt > -1, 'the Choose File button must be in the head portal');
  assert.ok(selectAt < chooseAt, 'the select must come before Choose File');
});

test('the old in-body row is gone: the select class appears once', () => {
  const uses = panel.match(/className="editor-scope-select"/g) || [];
  assert.equal(uses.length, 1, 'the source select must render exactly once');
  assert.equal(panel.includes('className="mixer-bar"'), false, 'the in-body mixer-bar row must be gone');
});