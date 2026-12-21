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

test('the part buttons sit in the same portal as Download and before it', () => {
  const buttonsAt = portal.indexOf('<ChunkStrip options={scopeOptions}');
  const downloadAt = portal.indexOf('>Download</button>');
  assert.ok(buttonsAt > -1, 'the part buttons must be in the head portal');
  assert.ok(downloadAt > -1, 'the Download button must be in the head portal');
  assert.ok(buttonsAt < downloadAt, 'the buttons must come before Download');
});

test('the part buttons render once: the old select class is gone and the mixer-bar row is gone', () => {
  assert.equal((panel.match(/<ChunkStrip options=\{scopeOptions\}/g) || []).length, 1, 'the part buttons render exactly once');
  assert.equal(panel.includes('className="mixer-bar"'), false, 'the in-body mixer-bar row must be gone');
});