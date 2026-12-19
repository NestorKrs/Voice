import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITOR_COLORS } from '../src/editorColors.js';

test('EDITOR_COLORS is frozen and holds only colour strings', () => {
  assert.equal(Object.isFrozen(EDITOR_COLORS), true, 'the palette must be frozen');
  for (const [key, value] of Object.entries(EDITOR_COLORS)) {
    assert.equal(typeof value, 'string', key + ' must be a string');
    assert.match(value, /^#[0-9a-f]{6}$|^rgba?\(/i, key + ' must be a hex or rgba colour');
  }
});

test('EDITOR_COLORS carries the listed values', () => {
  assert.equal(EDITOR_COLORS.surface, '#0e1013');
  assert.equal(EDITOR_COLORS.frame, '#262b32');
  assert.equal(EDITOR_COLORS.grid, '#262b32');
  assert.equal(EDITOR_COLORS.rulerText, '#a0a5ac');
  assert.equal(EDITOR_COLORS.wave, '#4fa9a2');
  assert.equal(EDITOR_COLORS.waveDim, 'rgba(79, 169, 162, 0.45)');
  assert.equal(EDITOR_COLORS.playhead, '#ff6f6f');
  assert.equal(EDITOR_COLORS.marker, '#ff6f6f');
  assert.equal(EDITOR_COLORS.selection, 'rgba(79, 169, 162, 0.18)');
  assert.equal(EDITOR_COLORS.fadeLine, '#6bd1c8');
  assert.equal(EDITOR_COLORS.text, '#a0a5ac');
  assert.equal(EDITOR_COLORS.fadeWash, 'rgba(0, 0, 0, 0.35)');
});