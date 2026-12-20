import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const blocks = readFileSync(new URL('../src/MixerBlocks.jsx', import.meta.url), 'utf8');
const session = readFileSync(new URL('../src/mixSession.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const editor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

test('Mixer offers a Clips (n) source option and loads it through the arrange path', () => {
  assert.ok(panel.includes('Clips ({pushedClips.length})'), 'the option must show the clip count');
  assert.ok(panel.includes("value=\"clips\""), 'the option value must be clips');
  assert.ok(panel.includes("if (value === 'clips') { loadClipsVoice(); return; }"), 'choosing Clips must load the arranged voice');
  assert.ok(panel.includes('arrangeClips'), 'arrangeClips must be used');
  assert.ok(panel.includes('arrangedSeconds'), 'arrangedSeconds must be used');
  assert.ok(panel.includes('defaultLayout'), 'defaultLayout must be used with a 0.3 s gap');
  assert.ok(panel.includes('MAX_ARRANGED_SECONDS'), 'the 600 s cap must be enforced');
  assert.ok(panel.includes('Voice is too long for the Mixer'), 'the exact voice-too-long reason must appear');
});

test('blockOffsets is a session field and part of the live snapshot', () => {
  assert.ok(session.includes("'blockOffsets'"), 'blockOffsets must be in SESSION_FIELDS');
  assert.ok(panel.includes('blockOffsets,'), 'blockOffsets must be in the live snapshot');
  assert.ok(panel.includes('const [blockOffsets, setBlockOffsets] = useState([])'), 'blockOffsets state must exist');
});

test('a drag commits once and rebuilds once, and MixerBlocks never commits on move', () => {
  const start = panel.indexOf('const commitBlockMove =');
  assert.ok(start > -1, 'commitBlockMove must exist');
  const end = panel.indexOf('\n  const blockBlocks', start);
  assert.ok(end > start, 'commitBlockMove must have a body');
  const commit = panel.slice(start, end);
  assert.equal((commit.match(/historyRef.current = push\(/g) || []).length, 1, 'one history entry per release');
  assert.equal((commit.match(/arrangeClips\(/g) || []).length, 1, 'one buffer rebuild per release');
  assert.ok(blocks.includes('onMove(block.id, drag.offsetSec)'), 'the move must be committed on release');
  assert.ok(blocks.includes('if (!drag.moved && Math.abs(dx) < MIN_DRAG_PX) return;'), 'the 4 px threshold must exist');
  assert.ok(blocks.includes('MAX_OFFSET_SEC'), 'offsets must be clamped to 600 s');
  assert.ok(blocks.includes('event.ctrlKey'), 'Ctrl must snap to neighbouring edges');
});

test('blocks render with the clip name, ellipsis and overlap styling', () => {
  assert.ok(blocks.includes('mixer-block-label'), 'the block label must render');
  assert.ok(blocks.includes('overlapping'), 'overlap must get the accent outline class');
  assert.ok(panel.includes('Blocks overlap: they are summed.'), 'the overlap message must appear');
  assert.ok(panel.includes('mixer-blocks-message'), 'the overlap message needs its element class');
});

test('the clip list pushes one clip to the Mixer and the App clears pushed clips on new text or drop', () => {
  assert.ok(editor.includes('const pushClip = (segment) =>'), 'the per-row push handler must exist');
  assert.ok(editor.includes('aria-label="Push voice to Mixer lane"'), 'the per-row push button must be labelled');
  assert.ok(editor.includes('pushClip(segment)'), 'the per-row button must call the push handler');
  assert.equal(editor.includes('Send to Mixer'), false, 'the head Send to Mixer button is gone');
  assert.ok(app.includes('const [pushedClips, setPushedClips] = useState(null)'), 'App must hold pushedClips');
  assert.ok(app.includes('setPushedClips(null)'), 'pushed clips must be clearable');
  assert.equal((app.match(/setPushedClips\(null\)/g) || []).length >= 2, true, 'both reset paths must clear them');
  assert.ok(panel.includes('pushedClipsRate'), 'the Mixer must receive the clip rate');
});

test('the new mixer-block code makes no speech requests or counter changes', () => {
  const combined = panel + blocks + editor;
  assert.ok(!combined.includes('requestSpeech'), 'no speech requests');
  assert.ok(!combined.includes('fetch('), 'no fetch');
  assert.ok(!combined.includes('requestCounter'), 'no counter changes');
});