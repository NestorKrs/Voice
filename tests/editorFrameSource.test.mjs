import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const mixerPanel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const clipDraw = readFileSync(new URL('../src/clipDraw.js', import.meta.url), 'utf8');
const mixerDraw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const rule = (selector) => css.split('\n').map((l) => l.trim()).find((l) => l.startsWith(selector + ' {'));

test('one edit-timecode class exists in CSS and is used by both editors', () => {
  assert.equal((css.match(/\.edit-timecode \{/g) || []).length, 1, 'one edit-timecode rule');
  const ruleText = rule('.edit-timecode');
  assert.ok(ruleText, 'the edit-timecode rule must exist');
  assert.ok(ruleText.includes('font-family: var(--font-mono)'), 'mono font');
  assert.ok(ruleText.includes('font-size: 20px'), '20px');
  assert.ok(ruleText.includes('font-variant-numeric: tabular-nums'), 'tabular nums');
  assert.ok(ruleText.includes('color: var(--accent, #4fa9a2)'), 'accent colour');
  assert.ok(ruleText.includes('background: var(--bg-app, #0e1013)'), 'app surface background');
  assert.ok(ruleText.includes('border: 1px solid var(--line, #262b32)'), 'line border');
  assert.ok(ruleText.includes('border-radius: var(--radius, 8px)'), 'radius token');
  assert.ok(ruleText.includes('padding: 6px 14px'), 'padding');
  assert.ok(ruleText.includes('justify-self: center'), 'centring via the grid cell')
  assert.equal((clipEditor.match(/className="edit-timecode"/g) || []).length, 1, 'clip editor uses it once');
  assert.equal((mixerPanel.match(/className="edit-timecode"/g) || []).length, 1, 'Mixer uses it once');
  assert.equal(css.includes('.clip-time {'), false, 'the old per-editor timecode rule must be gone');
});

test('the clip editor frame and every Mixer lane share one frame look', () => {
  const wave = rule('.clip-wave');
  assert.ok(wave, '.clip-wave rule must exist');
  assert.ok(wave.includes('background: var(--bg-app, #0e1013)'), 'clip frame surface');
  assert.ok(wave.includes('border: 1px solid var(--line, #262b32)'), 'clip frame border');
  assert.ok(wave.includes('border-radius: var(--radius, 8px)'), 'clip frame radius');
  assert.ok(!wave.includes('box-shadow'), 'clip frame has no shadow');
  const lane = rule('.mixer-lane');
  assert.ok(lane, '.mixer-lane rule must exist');
  assert.ok(lane.includes('background: var(--bg-app, #0e1013)'), 'lane surface');
  assert.ok(lane.includes('border: 1px solid var(--line, #262b32)'), 'lane border');
  assert.ok(lane.includes('border-radius: var(--radius, 8px)'), 'lane radius');
  assert.ok(!lane.includes('box-shadow'), 'lane has no shadow');
  assert.ok(!lane.includes('rgba('), 'the lane rule paints no teal tint');
});

test('the clip editor toolbar and the Mixer icon buttons use one edit-tool class', () => {
  assert.equal((css.match(/\.edit-tool \{/g) || []).length, 1, 'one edit-tool rule');
  const tool = rule('.edit-tool');
  assert.ok(tool.includes('width: 32px') && tool.includes('height: 32px'), '32px square');
  assert.ok(tool.includes('border-radius: var(--radius, 8px)'), 'radius token');
  assert.ok(css.includes('.edit-tool svg { width: 18px; height: 18px; }'), '18px icon');
  assert.equal((clipEditor.match(/edit-tool/g) || []).length, 4, 'only loop, sentence cuts, blade and trash carry edit-tool');
  assert.equal((mixerPanel.match(/edit-tool/g) || []).length >= 10, true, 'Mixer icon buttons carry edit-tool');
  assert.ok(css.includes('.clip-transport { display: flex; align-items: center; gap: 8px;'), 'clip toolbar gap 8');
  assert.ok(css.includes('.mixer-lane-buttons { flex: none; display: flex; flex-wrap: wrap; gap: 8px;'), 'lane buttons gap 8');
});

test('both editors import editorColors and the drawing modules carry no hex literal', () => {
  assert.ok(clipEditor.includes("import { EDITOR_COLORS } from './editorColors.js';"), 'clip editor imports the palette');
  assert.ok(mixerPanel.includes("import { EDITOR_COLORS } from './editorColors.js';"), 'Mixer imports the palette');
  assert.ok(clipEditor.includes('EDITOR_COLORS.wave') && clipEditor.includes('EDITOR_COLORS.frame') && clipEditor.includes('EDITOR_COLORS.surface'), 'clip editor draws with the palette roles');
  assert.ok(mixerPanel.includes('EDITOR_COLORS.wave') && mixerPanel.includes('EDITOR_COLORS.frame') && mixerPanel.includes('EDITOR_COLORS.surface'), 'Mixer draws with the palette roles');
  assert.equal(clipDraw.match(/#[0-9a-fA-F]{6}/g), null, 'clipDraw has no hex literal');
  assert.equal(mixerDraw.match(/#[0-9a-fA-F]{6}/g), null, 'mixerDraw has no hex literal');
  assert.ok(clipDraw.includes('EDITOR_COLORS.marker') && clipDraw.includes('EDITOR_COLORS.playhead') && clipDraw.includes('EDITOR_COLORS.fadeWash'), 'clipDraw uses the marker, playhead and wash roles');
});