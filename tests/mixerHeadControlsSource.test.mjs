import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const portalStart = panel.indexOf('{headSlot ? createPortal(');
const portalEnd = panel.indexOf('</>, headSlot) : null}');
const portal = panel.slice(portalStart, portalEnd);

test('there is no Choose File button and the old labels are gone', () => {
  assert.equal(panel.includes('>Choose File</button>'), false, 'the Choose File button must be gone');
  assert.equal(panel.includes('Choose File Only'), false, 'Choose File Only must be gone');
  assert.equal(panel.includes('Choose music file'), false, 'Choose music file must be gone');
});

test('the source select sits in the same portal as Download mix and before it', () => {
  const selectAt = portal.indexOf('aria-label="Voice source"');
  const downloadAt = portal.indexOf('>Download mix</button>');
  assert.ok(selectAt > -1, 'the source select must be in the head portal');
  assert.ok(downloadAt > -1, 'the Download mix button must be in the head portal');
  assert.ok(selectAt < downloadAt, 'the select must come before Download mix');
});

test('the old in-body row is gone: the select class appears once', () => {
  const uses = panel.match(/className="editor-scope-select"/g) || [];
  assert.equal(uses.length, 1, 'the source select must render exactly once');
  assert.equal(panel.includes('className="mixer-bar"'), false, 'the in-body mixer-bar row must be gone');
});