import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = readFileSync(fileURLToPath(new URL('../src/MixerPanel.jsx', import.meta.url)), 'utf8');
const css = readFileSync(fileURLToPath(new URL('../src/App.css', import.meta.url)), 'utf8');

// The playhead lives inside the shared timeline box, not at the panel edge.
test('playhead lives inside the lanes wrapper', () => {
  const wrap = source.indexOf('className="mixer-timeline"');
  assert.ok(wrap > -1, 'timeline wrapper exists');
  const head = source.indexOf('className="mixer-playhead"');
  assert.ok(head > wrap, 'playhead is inside the timeline wrapper');
  assert.ok(source.indexOf('</div>', head) > head, 'playhead closes after the wrapper opens');
});

// A ruler canvas exists for the ticks and labels.
test('a ruler canvas exists', () => {
  assert.match(source, /className="mixer-ruler-canvas"/, 'ruler canvas markup');
  assert.match(source, /rulerCanvasRef/, 'ruler canvas ref wired');
});

// Mute, Duck and Loop use the switch markup.
test('Mute, Duck and Loop use the switch class', () => {
  const switches = source.match(/className="switch"/g) || [];
  assert.equal(switches.length, 4, 'four switches (voice, music, duck, loop)');
  assert.match(source, /aria-label="Mute the voice"/, 'mute voice switch');
  assert.match(source, /aria-label="Mute the music"/, 'mute music switch');
  assert.match(source, /aria-label="Duck"/, 'duck switch');
  assert.match(source, /aria-label="Loop"/, 'loop switch');
});

// The Mixer has no transport of its own; the bottom bar drives it.
test('the Mixer renders no transport controls', () => {
  assert.equal(/className="player-control player-stop"/.test(source), false, 'no stop control in the Mixer');
  assert.equal(/player-control play-primary/.test(source), false, 'no play control in the Mixer');
  assert.equal(/transport-side transport-left/.test(source), false, 'no transport side in the Mixer');
});

// No bare checkbox input remains outside the switch markup.
test('no bare checkbox input remains outside the switch markup', () => {
  const bare = source.match(/type="checkbox"/g) || [];
  assert.equal(bare.length, 0, 'every checkbox uses the expression form inside .switch');
  const expr = source.match(/type=\{'checkbox'\}/g) || [];
  assert.equal(expr.length, 4, 'four switch checkboxes');
});

// The lanes fill the timeline height and the playhead is lane-scoped in CSS.
test('lanes and playhead CSS follow the lane column', () => {
  assert.match(css, /\.mixer-lanes \{[^}]*flex: none/, 'lanes stay top-aligned');
  assert.match(css, /\.mixer-playhead \{ position: absolute/, 'playhead absolutely positioned in .mixer-lanes');
});