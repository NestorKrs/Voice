import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Source-scan tests for batch 20261208-10 task 2: Loop and Duck are
// highlighted icon buttons in the Mixer. .jsx cannot be compiled here, so
// this proves markup text only; the look/highlight are the owner's live check.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const editor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const rowAt = panel.indexOf('className="mixer-mix-row"');
const row = panel.slice(rowAt, panel.indexOf('mixer-message', rowAt));

function buttonSlice(label) {
  const at = panel.indexOf(`aria-label="${label}"`);
  assert.ok(at > -1, `expected a button with aria-label ${label}`);
  return panel.slice(panel.lastIndexOf('<button', at), panel.indexOf('</button>', at) + '</button>'.length);
}

function buttonSliceExpr(expr) {
  const inner = expr.replace(/^\{|\}$/g, '');
  const at = panel.indexOf(`aria-label={${inner}}`);
  assert.ok(at > -1, `expected a button with aria-label {${inner}}`);
  return panel.slice(panel.lastIndexOf('<button', at), panel.indexOf('</button>', at) + '</button>'.length);
}

test('both buttons exist with aria-pressed and the exact titles', () => {
  const duck = buttonSliceExpr('{"Duck track " + track.track}');
  const loop = buttonSliceExpr('{"Loop track " + track.track}');
  assert.ok(duck.includes('aria-pressed={track.duck}'), 'duck pressed state');
  assert.ok(loop.includes('aria-pressed={track.loop}'), 'loop pressed state');
  assert.ok(duck.includes("title={'Duck track ' + track.track}"), 'numbered duck title');
  assert.ok(loop.includes("title={'Loop track ' + track.track}"), 'numbered loop title');
});

test('both buttons carry the highlighted-state class driven by their param', () => {
  assert.ok(buttonSliceExpr('{"Duck track " + track.track}').includes("className={'icon-btn edit-tool' + (track.duck ? ' play-active' : '')}"));
  assert.ok(buttonSliceExpr('{"Loop track " + track.track}').includes("className={'icon-btn edit-tool' + (track.loop ? ' play-active' : '')}"));
});

test('the Loop button svg is copied exactly from the clip editor loop button', () => {
  const at = editor.indexOf('aria-label="Loop clips"');
  const svg = editor.slice(editor.indexOf('<svg', at), editor.indexOf('</svg>', at) + '</svg>'.length);
  assert.ok(svg.includes('<path d="M17 1l4 4-4 4"/>'), 'clip editor loop svg found');
  assert.ok(panel.includes(svg), 'Mixer loop button must carry the identical svg');
});

test('all Duck buttons use the video lane svg shell and paths', () => {
  const videoSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 5L6 9H2v6h4l5 4V5z" /><path d="M15.5 15.5L19 19M19 15.5l-3.5 3.5" /></svg>';
  assert.ok(panel.includes(videoSvg), 'video lane duck svg');
  assert.ok(buttonSliceExpr('{"Duck track " + track.track}').includes(videoSvg), 'track Duck must use the video svg');
  assert.ok(buttonSlice('Duck video').includes(videoSvg), 'video Duck must use its own svg');
  assert.equal(panel.includes('<path d="M12 4v11"'), false, 'the old down-arrow duck icon must be gone');
});

test('the Mixer row no longer contains the switch markup or its labels', () => {
  assert.equal(row.includes('className="switch"'), false, 'no switch in the mix row');
  assert.equal(row.includes("type={'checkbox'}"), false, 'no checkbox in the mix row');
  assert.equal(panel.includes('mixer-mix-label'), false, 'the text labels are gone');
  assert.equal(panel.includes('className="switch"'), false, 'no switch markup anywhere in the panel');
});

test('the Duck button is never disabled by the duck param', () => {
  const duck = buttonSliceExpr('{"Duck track " + track.track}');
  assert.equal(duck.includes('disabled'), false, 'duck button opening tag carries no disabled');
  assert.equal(panel.includes('disabled={params.duck}'), false, 'no disabled-when-on expression');
});

test('the pressed style is the shared play-active highlight and the shared switch rules remain', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-track-controls .icon-btn.play-active'));
  assert.ok(rule, 'expected the track-controls play-active rule (same highlight as the mute buttons)');
  assert.ok(rule.includes('.mixer-mix-row .icon-btn.play-active'), 'mix-row Loop button shares the same rule');
  assert.ok(rule.includes('background: var(--accent-fill)'), 'pressed background');
  assert.equal(css.includes('.mixer-mix-row .icon-btn.active'), false, 'the old mix-row active rule must be gone');
  assert.equal(css.includes('.mixer-panel .switch'), false, 'Mixer-only switch CSS removed');
  assert.equal(css.includes('.mixer-mix-label'), false, 'label CSS removed');
  assert.ok(css.includes('.drawer .switch {'), 'shared Settings switch rules stay');
});

test("the clip editor's loop button carries the shared play-active class", () => {
  assert.ok(editor.includes("className={'icon-btn edit-tool' + (loopOn ? ' play-active' : '')}"), 'clip loop class');
  assert.ok(editor.includes('aria-label="Loop clips"'), 'clip loop label');
  assert.ok(editor.includes('aria-pressed={loopOn}'), 'clip loop pressed');
});

test('the video Duck button carries the shared play-active class', () => {
  const duck = buttonSlice('Duck video');
  assert.ok(duck.includes("className={'icon-btn edit-tool' + (params.videoDuck ? ' play-active' : '')}"), 'video Duck active class');
  assert.ok(duck.includes('aria-pressed={params.videoDuck}'), 'video Duck pressed state');
  assert.ok(duck.includes('disabled={!videoAudioInfo || videoAudioRemoved}'), 'video Duck disabled only without audio');
});
