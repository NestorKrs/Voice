// retargeted 20261227-5: the lanes are a flex column with one box, not an equal-height grid.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = readFileSync(fileURLToPath(new URL('../src/MixerPanel.jsx', import.meta.url)), 'utf8');
const css = readFileSync(fileURLToPath(new URL('../src/App.css', import.meta.url)), 'utf8');

// The playhead lives inside the shared timeline box, not at the panel edge.
test('playhead lives inside the timeline rows', () => {
  const wrap = source.indexOf('className="mixer-timeline-rows"');
  assert.ok(wrap > -1, 'timeline wrapper exists');
  const head = source.indexOf('className="mixer-playhead"');
  assert.ok(head > wrap, 'playhead is inside the timeline rows');
  assert.ok(source.indexOf('</div>', head) > head, 'playhead closes after the wrapper opens');
});

// A ruler canvas exists for the ticks and labels.
test('a ruler canvas exists', () => {
  assert.match(source, /className="mixer-ruler-canvas"/, 'ruler canvas markup');
  assert.match(source, /rulerCanvasRef/, 'ruler canvas ref wired');
});

// Duck and Loop are icon buttons (batch 20261208-10); no switch markup remains.
test('Duck and Loop are icon buttons with their exact labels', () => {
  assert.equal(source.includes('className="switch"'), false, 'no switch markup remains in the Mixer');
  assert.match(source, /aria-label="Duck video"/, 'duck button');
  assert.match(source, /aria-label="Loop video"/, 'loop button');
});

// The Mixer has no transport of its own; the bottom bar drives it.
test('the Mixer renders no transport controls', () => {
  assert.equal(/className="player-control player-stop"/.test(source), false, 'no stop control in the Mixer');
  assert.equal(/player-control play-primary/.test(source), false, 'no play control in the Mixer');
  assert.equal(/transport-side transport-left/.test(source), false, 'no transport side in the Mixer');
});

// No checkbox remains in the Mixer (Duck/Loop are buttons, batch 20261208-10).
test('no checkbox remains in the Mixer', () => {
  const expr = source.match(/type=\{'checkbox'\}/g) || [];
  assert.equal(expr.length, 0, 'no switch checkboxes remain');
});

// The lanes fill the timeline height and the playhead is lane-scoped in CSS.
test('lanes and playhead CSS follow the lane column', () => {
  assert.match(css, /\.mixer-lanes \{[^}]*display: flex/, 'lanes are a flex column, not an equal-height grid');
  assert.match(css, /\.mixer-lanes \{[^}]*flex-direction: column/, 'the lanes stack vertically');
  assert.match(css, /\.mixer-lanes \{[^}]*gap: var\(--mixer-lane-gap\)/, 'the lanes share the one gap variable');
  assert.match(css, /\.mixer-track-box > \.mixer-track-row \{[^}]*border-bottom: 1px solid/, 'the six tracks split into one box with thin dividers');
  assert.match(css, /\.mixer-playhead \{ position: absolute/, 'playhead absolutely positioned in .mixer-lanes');
});