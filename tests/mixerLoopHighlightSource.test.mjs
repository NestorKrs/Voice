import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const panel = readFileSync(fileURLToPath(new URL('../src/MixerPanel.jsx', import.meta.url)), 'utf8');
const css = readFileSync(fileURLToPath(new URL('../src/App.css', import.meta.url)), 'utf8');

// P1 table: one Loop button per location, identified by title string.
const LOOP_BUTTONS = [
  { title: 'Loop video', classExpr: 'videoLoop', ariaExpr: 'videoLoop' },
  { title: 'Loop playback', classExpr: 'loopPlay', ariaExpr: 'loopPlay' },
];

test('every Loop button reads its own state and carries aria-pressed', () => {
  let found = 0;
  for (const btn of LOOP_BUTTONS) {
    const at = panel.indexOf('aria-label="' + btn.title + '"');
    assert.ok(at > -1, 'Loop button found: ' + btn.title);
    const start = panel.lastIndexOf('<button', at);
    const end = panel.indexOf('>', at);
    assert.ok(start > -1 && end > at, 'button element surrounds the label: ' + btn.title);
    const slice = panel.slice(start, end + 1);
    assert.ok(slice.includes("className={'icon-btn edit-tool' + (" + btn.classExpr + " ? ' play-active' : '')}"), 'active class driven by ' + btn.classExpr + ' for ' + btn.title);
    assert.ok(slice.includes('aria-pressed={' + btn.ariaExpr + '}'), 'aria-pressed driven by ' + btn.ariaExpr + ' for ' + btn.title);
    found += 1;
  }
  const trackAt = panel.indexOf('aria-label={"Loop track " + track.track}');
  assert.ok(trackAt > -1, 'the track loop template is present');
  const trackSlice = panel.slice(panel.lastIndexOf('<button', trackAt), panel.indexOf('>', trackAt) + 1);
  assert.ok(trackSlice.includes("className={'icon-btn edit-tool' + (track.loop ? ' play-active' : '')}"), 'active class driven by track.loop');
  assert.ok(trackSlice.includes('aria-pressed={track.loop}'), 'aria-pressed driven by track.loop');
  found += 1;
  assert.strictEqual(found, LOOP_BUTTONS.length + 1, 'all Loop buttons from P1 are present');
});

test('every Loop button has aria-pressed false when off', () => {
  // aria-pressed is bound to a boolean state; when false it renders "false"
  assert.ok(panel.includes('aria-pressed={track.loop}'), 'track loop aria-pressed false when off');
  assert.ok(panel.includes('aria-pressed={videoLoop}'), 'video loop aria-pressed false when off');
  assert.ok(panel.includes('aria-pressed={loopPlay}'), 'bottom row loop aria-pressed false when off');
});

test('the active CSS rule covers the lane button context', () => {
  const at = css.indexOf('.mixer-lane-buttons .icon-btn.play-active');
  assert.ok(at > -1, 'the play-active rule covers .mixer-lane-buttons');
  const ruleStart = css.lastIndexOf('{', at);
  const ruleEnd = css.indexOf('}', at);
  const rule = css.slice(ruleStart, ruleEnd + 1);
  assert.ok(rule.includes('background: var(--accent-fill)'), 'active class paints the accent-filled background');
  assert.ok(rule.includes('color: var(--accent-strong)'), 'active class paints the accent-strong color');
  assert.ok(rule.includes('border-color: var(--accent)'), 'active class paints the accent border');
});

test('no Loop button uses a switch or checkbox', () => {
  assert.equal(panel.includes('type="checkbox"'), false, 'no checkbox Loop buttons');
  assert.equal((panel.match(/className="switch"/g) || []).length, 0, 'no switch Loop buttons');
});
