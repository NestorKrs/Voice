// retargeted 20261227-5: the Mixer uses its own one-line MixerHead, not the shared LaneHeader.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const css = read('src/App.css');
const clip = read('src/ClipEditor.jsx');
const mixer = read('src/MixerPanel.jsx');
const laneHeader = read('src/LaneHeader.jsx');

// One declaration block: the selector line plus its declarations, ending at
// the first line that is only a closing brace (single-line rules return one line).
const block = (sheet, selector) => {
  const lines = sheet.split('\n');
  const i = lines.findIndex((l) => l.trim().startsWith(selector + ' {'));
  if (i === -1) return '';
  const first = lines[i];
  if (first.trim().endsWith('}')) return first;
  let out = first;
  for (let j = i + 1; j < lines.length; j += 1) {
    out += '\n' + lines[j];
    if (lines[j].trim() === '}') break;
  }
  return out;
};

test('the VOICE lane heads share one rule set and both editors use it', () => {
  const laneHead = block(css, '.edit-lane-head');
  assert.ok(laneHead.includes('padding: 6px'), 'the lane head keeps its 6px padding');
  assert.ok(laneHead.includes('display: flex'), 'the lane head is a flex column');
  assert.ok(laneHead.includes('overflow: hidden'), 'the lane head clips its content');

  const name = block(css, '.mixer-track-head-name');
  assert.ok(name.includes('font-size: 11px'), 'the lane label is 11px');
  assert.ok(name.includes('letter-spacing: 0.08em'), 'the lane label keeps its tracking');
  assert.ok(name.includes('text-transform: uppercase'), 'the lane label is uppercase');

  const length = block(css, '.mixer-voice-length');
  assert.ok(length.includes('font-size: 12px'), 'the lane duration is 12px');
  assert.ok(length.includes('tabular-nums'), 'the lane duration is tabular');

  assert.ok(laneHeader.includes('edit-lane-head') && laneHeader.includes('mixer-track-head-name') && laneHeader.includes('mixer-voice-length'), 'LaneHeader owns the shared lane head classes');
  assert.ok(clip.includes('import LaneHeader') && clip.includes('<LaneHeader'), 'the clip editor uses the shared lane header');
  assert.ok(mixer.includes('function MixerHead') && mixer.includes('mixer-lane-head-line'), 'the Mixer uses its own one-line header component');
});

test('the ruler row is one band with a 6px gap in both editors and no per-editor ruler rule', () => {
  const ruler = block(css, '.edit-ruler');
  assert.ok(ruler.includes('height: 20px'), 'the ruler row is 20px');
  assert.ok(ruler.includes('background: rgba(0, 0, 0, 0.35)'), 'the ruler band uses the Mixer background');
  assert.ok(ruler.includes('border-bottom: 1px solid var(--line, #262b32)'), 'the ruler has a 1px bottom line');
  assert.ok(ruler.includes('box-sizing: border-box'), 'the border stays inside the 20px');

  const mixerRuler = block(css, '.mixer-ruler');
  assert.ok(!mixerRuler.includes('height:'), 'the Mixer ruler no longer owns its height');
  assert.ok(!mixerRuler.includes('background:'), 'the Mixer ruler no longer owns its background');

  assert.ok(mixer.includes('className="mixer-ruler edit-ruler"'), 'the Mixer ruler carries the shared ruler class');
  assert.ok(css.includes('.clip-wave { position: relative; width: 100%; height: 140px; margin-top: 6px;'), 'the clip ruler-to-frame gap is 6px');
  assert.ok(css.includes('.mixer-lanes-wrap { position: relative; width: 100%; min-height: 0; min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 6px; }'), 'the Mixer ruler-to-lane gap is 6px and the lanes wrap stretches to fill the timeline rows');
});

test('the clip ruler row has one playhead overlay painted through a ref', () => {
  const overlay = block(css, '.edit-ruler-playhead');
  assert.ok(overlay.includes('top: 0; bottom: 0'), 'the overlay spans the ruler height');
  assert.ok(overlay.includes('width: 1px'), 'the overlay is one pixel wide');
  assert.ok(overlay.includes('background: var(--signal, #ff6f6f)'), 'the overlay uses the signal colour');
  assert.ok(overlay.includes('pointer-events: none'), 'the overlay never eats the ruler drag');
  assert.ok(overlay.includes('display: none'), 'the overlay starts hidden');

  assert.ok(clip.includes('edit-ruler-playhead'), 'the clip ruler row renders the overlay');
  assert.equal((clip.match(/edit-ruler-playhead/g) || []).length, 1, 'one markup element for the overlay');
  assert.ok(css.includes('.edit-ruler-playhead'), 'the CSS owns the overlay class');
  assert.ok(!/useState\([^)]*RulerPlayhead/.test(clip), 'no new React state is added for the ruler playhead');
  assert.ok(clip.includes('editRulerPlayheadRef.current.style.left'), 'the draw callback sets the overlay left through the ref');
  assert.ok(clip.includes('editRulerPlayheadRef.current.style.display'), 'the draw callback hides the overlay outside the view');
  assert.ok(clip.includes('((position - start) / span) * 100'), 'the overlay uses the view percentage formula');
});