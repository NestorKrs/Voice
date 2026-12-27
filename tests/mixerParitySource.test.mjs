import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const rule = (sel) => css.split('\n').find((l) => l.startsWith(sel + ' {')) || '';

test('mixer playhead uses the coral variable at 2px', () => {
  const r = rule('.mixer-playhead');
  assert.ok(r.includes('width: 2px'), r);
  assert.ok(r.includes('background: var(--coral)'), r);
  assert.ok(r.includes('pointer-events: none'), r);
});

test('coral token is aliased on the mixer panel root and not duplicated as the accent', () => {
  assert.ok(rule('.mixer-panel').includes('--mixer-coral: var(--coral)'), rule('.mixer-panel'));
  assert.equal((css.match(/--mixer-coral:/g) || []).length, 1);
  assert.ok(!css.includes('--accent: #ff6f6f'));
});

test('playhead z-index is above the selected clip block', () => {
  const z = (r) => Number((r.match(/z-index: (\d+)/) || [])[1]);
  assert.ok(z(rule('.mixer-sfx-block-selected')) >= 0, rule('.mixer-sfx-block-selected'));
  assert.ok(z(rule('.mixer-playhead')) > z(rule('.mixer-sfx-block-selected')), 'playhead above selected block');
});

test('lane and ruler rules carry the copied clip editor values', () => {
  const lane = rule('.mixer-lane');
  assert.ok(lane.includes('min-height: 0'), lane);
  assert.ok(lane.includes('height: auto'), lane);
  assert.ok(lane.includes('flex: none'), lane);
  assert.ok(!lane.includes('flex: 1 1 0'), lane);
  assert.ok(!lane.includes('min-height: 112px'), lane);
  assert.ok(lane.includes('border: 1px solid var(--line, #262b32)'), lane);
  assert.ok(lane.includes('border-radius: var(--radius, 8px)'), lane);
  assert.ok(lane.includes('background: var(--bg-app, #0e1013)'), lane);
  assert.ok(lane.includes('overflow: hidden'), lane);
  const ruler = rule('.mixer-ruler');
  assert.ok(ruler.includes('position: relative'), ruler);
  assert.ok(!ruler.includes('height:'), 'the Mixer ruler height comes from the shared .edit-ruler rule');
  assert.ok(!ruler.includes('background:'), 'the Mixer ruler background comes from the shared .edit-ruler rule');
  assert.ok(css.includes('--mixer-ruler-height: 20px'), 'the ruler height token keeps the clip editor 20px value');
  assert.ok(rule('.edit-ruler').includes('height: 20px'), 'the shared ruler rule sets the height');
  assert.ok(rule('.edit-ruler').includes('background: rgba(0, 0, 0, 0.35)'), 'the shared ruler rule sets the band');
  assert.ok(panel.includes('className="edit-timecode"'), 'timer chip reuses edit-timecode');
  assert.equal(panel.includes('mixer-playhead-handle'), false, 'the old ruler handle is gone');
  assert.equal(css.includes('.mixer-playhead-handle'), false, 'the old ruler handle CSS is gone');
  assert.ok(panel.includes('className="mixer-playhead"'), 'the playhead line is rendered');
  assert.equal((panel.match(/className="mixer-playhead"/g) || []).length, 1, 'one playhead line');
});

test('clip editor playhead and wave rules are unchanged', () => {
  assert.ok(css.includes('.clip-playhead-handle { position: absolute; top: 0; width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-top: 8px solid var(--signal, #ff6f6f); transform: translateX(-50%); pointer-events: none; }'));
  assert.ok(css.includes('.clip-wave { position: relative; width: 100%; height: 140px;'));
});

test('exactly one spanning mixer playhead line is rendered', () => {
  assert.equal((panel.match(/className="mixer-playhead"/g) || []).length, 1);
});
