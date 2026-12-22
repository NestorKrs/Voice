import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const portalStart = panel.indexOf('{headSlot ? createPortal(');
const portalEnd = panel.indexOf(': null}', portalStart);
const portal = panel.slice(portalStart, portalEnd);

test('there is no Choose File button and the old labels are gone', () => {
  assert.equal(panel.includes('>Choose File</button>'), false, 'the Choose File button must be gone');
  assert.equal(panel.includes('Choose File Only'), false, 'Choose File Only must be gone');
  assert.equal(panel.includes('Choose music file'), false, 'Choose music file must be gone');
});

test('the part buttons sit at the bottom of the mixer, outside the head portal', () => {
  assert.equal(portal.includes('<ChunkStrip'), false, 'the head portal must not hold the part buttons');
  assert.equal(panel.includes('onSelect={onScopeChange}'), false, 'the old head scope handler must be gone');
  const rowAt = panel.indexOf('className="mixer-part-row"');
  const messageAt = panel.indexOf('className="mixer-message"');
  assert.ok(rowAt > -1, 'the part row wrapper exists');
  assert.ok(rowAt > messageAt, 'the row is below the status message');
  assert.equal((panel.match(/<ChunkStrip options=\{scopeOptions\}/g) || []).length, 1, 'the part buttons render exactly once, at the bottom');
});

test('the part buttons render once: the old select class is gone and the mixer-bar row is gone', () => {
  assert.equal((panel.match(/<ChunkStrip options=\{scopeOptions\}/g) || []).length, 1, 'the part buttons render exactly once');
  assert.equal(panel.includes('className="mixer-bar"'), false, 'the in-body mixer-bar row must be gone');
});