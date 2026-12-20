import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Rewritten 2026-12-09 for the 0.2.235-beta document-level box. On the old
// 0.2.234 code these assertions fail: (1) one document pointerdown listener,
// (2) createPortal + position:fixed + z-index 9000, (3) no setPointerCapture
// on the box path, (5) body.mixer-box-dragging, (6) removeAllRanges,
// (7) selectstart, (8) App.css user-select rules, (9) mousedown gating by
// the ignore rules, (10) one-shot document click suppression, (11) no
// left-button pan handler on the lanes. The threshold, no-Escape,
// no-speech and browserOpen checks also pass on the old code.

test('one document pointerdown listener is added and removed in one effect', () => {
  const panel = read('../src/MixerPanel.jsx');
  const pointerAdds = panel.match(/document\.addEventListener\('pointerdown'/g) || [];
  const pointerRemoves = panel.match(/document\.removeEventListener\('pointerdown'/g) || [];
  assert.equal(pointerAdds.length, 1);
  assert.equal(pointerRemoves.length, 1);
  const effectStart = panel.indexOf('useEffect(() => {');
  const pointerAdd = panel.indexOf("document.addEventListener('pointerdown'");
  assert.ok(effectStart > -1, 'a useEffect exists');
  assert.ok(pointerAdd > effectStart, 'the pointerdown add is inside an effect');
  const pointerRemove = panel.indexOf("document.removeEventListener('pointerdown'", pointerAdd);
  assert.ok(pointerRemove > pointerAdd, 'the pointerdown remove is after the add');
  const effectEnd = panel.indexOf('  }, []);', pointerAdd);
  assert.ok(effectEnd > pointerRemove, 'the add and remove share one effect');
});

test('box is portaled to document.body with fixed CSS and z-index 9000', () => {
  const panel = read('../src/MixerPanel.jsx');
  const css = read('../src/App.css');
  assert.match(panel, /createPortal\(<div className="mixer-box-select"/);
  assert.match(panel, /document\.body/);
  assert.match(css, /\.mixer-box-select \{ position: fixed;[^}]*z-index: 9000;/);
  assert.match(css, /pointer-events: none/);
});

test('the box path never calls setPointerCapture', () => {
  const panel = read('../src/MixerPanel.jsx');
  const start = panel.indexOf('const onDocumentPointerDown');
  const effectEnd = panel.indexOf('  }, []);', start);
  assert.ok(start > -1 && effectEnd > start, 'the document effect exists');
  const boxPath = panel.slice(start, effectEnd);
  assert.ok(!boxPath.includes('setPointerCapture'));
});

test('threshold uses boxExceeded with 4px and hides the box before it', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.match(panel, /boxExceeded\([^)]*4\)/);
  assert.match(panel, /if \(!gesture\.moved && !boxExceeded\([^)]*4\)\) return;/);
  assert.ok(panel.indexOf('boxExceeded') < panel.indexOf('setBoxRect(box)'), 'no box rect before the threshold');
});

test('body.mixer-box-dragging is added and removed', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.match(panel, /classList\.add\('mixer-box-dragging'\)/);
  assert.match(panel, /classList\.remove\('mixer-box-dragging'\)/);
});

test('removeAllRanges is called on the threshold', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.match(panel, /window\.getSelection\(\)\?\.removeAllRanges\(\)/);
});

test('selectstart is prevented while dragging', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.match(panel, /document\.addEventListener\('selectstart'/);
  assert.match(panel, /document\.removeEventListener\('selectstart'/);
  assert.match(panel, /const onDocumentSelectStart/);
  assert.match(panel, /document\.addEventListener\('selectstart', onDocumentSelectStart, true\)/);
  assert.ok(panel.includes("mixer-box-dragging')) event.preventDefault();"), 'the handler prevents selection while dragging');
});

test('App.css disables selection in the panel and excepts inputs and textareas', () => {
  const css = read('../src/App.css');
  assert.match(css, /\.mixer-panel, \.mixer-panel \* \{ user-select: none; \}/);
  assert.match(css, /\.mixer-panel input, \.mixer-panel textarea \{ user-select: text; \}/);
  assert.match(css, /body\.mixer-box-dragging, body\.mixer-box-dragging \* \{ user-select: none; cursor: crosshair; \}/);
});

test('mousedown preventDefault is gated by the ignore rules', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.match(panel, /document\.addEventListener\('mousedown'/);
  assert.match(panel, /document\.removeEventListener\('mousedown'/);
  assert.match(panel, /const onDocumentMouseDown/);
  assert.match(panel, /if \(isIgnoredTarget\(event\.target\)\) return;/);
  assert.match(panel, /event\.preventDefault\(\);/);
});

test('the click suppression is a one-shot document click listener', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.match(panel, /const suppressNextClick = \(\) =>/);
  assert.match(panel, /document\.addEventListener\('click', onClick, true\)/);
  assert.match(panel, /document\.removeEventListener\('click', onClick, true\)/);
  assert.match(panel, /setTimeout\(\(\) => \{/);
  assert.match(panel, /clickHandlerRef\.current === onClick/);
});

test('no left-button pan handler remains on the lanes', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.ok(!panel.includes('className="mixer-lane" onClick={seekAt} onPointerDown={onPanDown}'));
  assert.ok(!panel.includes('onPanDown(event, true)'));
  assert.match(panel, /onPointerDown=\{onRulerDown\}/);
});

test('the keydown has no Escape branch', () => {
  const panel = read('../src/MixerPanel.jsx');
  const keydown = panel.slice(panel.indexOf('onMixerKeyDown'), panel.indexOf('onMixerKeyDown') + 20000);
  assert.ok(!keydown.includes('Escape'));
});

test('no speech requests or network calls in the mix panel', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.ok(!panel.includes('requestSpeech'));
  assert.ok(!panel.includes('speak('));
  assert.ok(!panel.includes('fetch('));
});

test('the lane draw deps do not include the removed popup state', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.ok(panel.includes('}, [voiceInfo, musicInfo, redraw, params.musicStartSec, mixSec, mixSamples, trimPreview, dragOffset, mixView]);'), 'lane draw deps');
  assert.equal(panel.includes('browserOpen'), false, 'popup state gone');
});

test('the box portal sizes from boxStyle and has no raw boxRect width/height', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.match(panel, /boxStyle\(/);
  assert.ok(!panel.includes('boxRect.width'), 'the portal must not use boxRect.width');
  assert.ok(!panel.includes('boxRect.height'), 'the portal must not use boxRect.height');
});

test('box select v3: visible wash, coral rings, batch/Alt helpers and shortcuts', () => {
  const panel = read('../src/MixerPanel.jsx');
  const css = read('../src/App.css');
  const shortcuts = read('../src/shortcuts.js');
  assert.match(css, /\.mixer-box-select \{[^}]*color-mix\(in srgb, var\(--accent\) 14%, transparent\)/);
  const boxRule = css.slice(css.indexOf('.mixer-box-select {'), css.indexOf('}', css.indexOf('.mixer-box-select {')));
  assert.ok(!boxRule.includes('var(--accent-fill)'), 'the box must not use the opaque accent fill');
  assert.match(css, /\.mixer-sfx-block-selected, \.mixer-music-block-selected \{[^}]*box-shadow: inset 0 0 0 2px var\(--mixer-coral\)/);
  assert.match(css, /\.mixer-sfx-block-selected::after, \.mixer-music-block-selected::after \{[^}]*border: 2px solid var\(--mixer-coral\)/, 'the ring must be drawn above the block canvas');
  assert.ok(!css.slice(css.indexOf('.mixer-sfx-block-selected'), css.indexOf('.mixer-sfx-block-loop')).includes('#'), 'no hex colours in the selected rules');
  assert.match(panel, /import \{[^}]*duplicateRecords[^}]*\} from '\.\/mixSfxLane\.js'/);
  assert.match(panel, /import \{[^}]*groupMoveDelta[^}]*\} from '\.\/mixSfxLane\.js'/);
  assert.ok(panel.includes('duplicateRecords({'), 'duplicateRecords is used');
  assert.ok(panel.includes('groupMoveDelta({'), 'groupMoveDelta is used');
  assert.ok(panel.includes('if (event.altKey)'), 'altKey is read in onSfxBlockDown');
  assert.ok(panel.includes('commitSfx(candidate);'), 'the duplicate path commits through commitSfx');
  assert.ok(panel.includes('setSfxSelectedIds(copies.map((copy) => copy.id));'), 'the selection becomes the new ids');
  assert.ok(panel.includes('suppressBlockClickRef.current = true;'), 'a moved block click is suppressed');
  assert.match(shortcuts, /Alt \+ Drag \(effect\)/);
});