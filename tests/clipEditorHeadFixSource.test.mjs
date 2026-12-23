import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const css = read('src/App.css');
const app = read('src/App.jsx');
const clip = read('src/ClipEditor.jsx');
const mixer = read('src/MixerPanel.jsx');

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

test('the Script panel head is one 32px line that never wraps and hides its label under 220px', () => {
  const head = block(css, '.text-panel .panel-head');
  assert.ok(head.includes('height: 32px'), 'the head needs a fixed 32px height');
  assert.ok(head.includes('min-width: 0'), 'the head needs min-width: 0');
  assert.ok(head.includes('overflow: hidden'), 'the head needs overflow: hidden');
  assert.ok(head.includes('align-items: center'), 'the head needs one vertical line');

  const title = block(css, '.text-panel .panel-title');
  assert.ok(title.includes('white-space: nowrap'), 'the label must not wrap');
  assert.ok(title.includes('flex: 0 0 auto'), 'the label must keep its width');
  assert.ok(title.includes('min-width: 0'), 'the label must be able to shrink');

  const stats = block(css, '.text-panel .panel-head > .text-head-stats');
  assert.ok(stats.includes('min-width: 0'), 'the stats need min-width: 0');
  assert.ok(stats.includes('overflow: hidden'), 'the stats need overflow: hidden');
  assert.ok(stats.includes('text-overflow: ellipsis'), 'the stats ellipsize instead of wrapping');
  assert.ok(stats.includes('white-space: nowrap'), 'the stats stay on one line');

  const kids = block(css, '.text-panel .panel-head > *');
  assert.ok(kids.includes('white-space: nowrap'), 'every head child stays on one line');
  assert.ok(kids.includes('flex: 0 0 auto'), 'every head child keeps its width');

  const q = css.slice(css.indexOf('@container (max-width: 220px)'));
  assert.ok(q.includes('.text-panel .panel-title { display: none; }'), 'the 220px query must hide the label');
  assert.ok(q.indexOf('display: none') < q.indexOf('}'), 'the hide rule must be inside the query block');

  const chevron = app.indexOf('className="text-panel-collapse"');
  const titleMarkup = app.indexOf('<span className="panel-title" aria-label="Script">Script</span>');
  assert.ok(chevron !== -1 && titleMarkup !== -1 && chevron < titleMarkup, 'the chevron stays before the label and clickable');
});

test('the highlight is a 4px pill with 0.15em horizontal padding and clone decoration', () => {
  const hl = block(css, '.text-panel .text-hl');
  assert.ok(hl.includes('border-radius: 4px'), 'the highlight radius must be 4px');
  assert.ok(hl.includes('padding: 0 0.15em'), 'the horizontal padding must be 0 0.15em');
  assert.ok(hl.includes('box-decoration-break: clone'), 'the decoration must clone');
  assert.ok(hl.includes('-webkit-box-decoration-break: clone'), 'the webkit decoration must clone');
  assert.ok(hl.includes('rgba(79, 169, 162, 0.30)'), 'the highlight keeps its background');
});

test('no head square button exists in either editor head', () => {
  const lane = readFileSync(new URL('../src/LaneHeader.jsx', import.meta.url), 'utf8');
  const all = app + clip + mixer + css + lane;
  assert.equal(/head-square|headSquare|square-btn/i.test(all), false, 'no stray head square button may exist');
  const clipHeadStart = clip.indexOf('<div className="studio-head-group">');
  const clipHeadEnd = clip.indexOf('</div>', clipHeadStart);
  const clipHead = clip.slice(clipHeadStart, clipHeadEnd);
  assert.ok(clipHead.includes('head-btn'), 'the clip head keeps Download and SRT');
  assert.equal(/icon-btn/.test(clipHead), false, 'the clip head has no icon button');
  assert.ok(lane.includes('mixer-track-head-name'), 'the lane header keeps the VOICE label');
  assert.ok(lane.includes('mixer-voice-length'), 'the lane header keeps the duration');
  assert.equal(/icon-btn/.test(lane), true, 'the lane header owns the mute icon button');

  for (const label of ['Mute voice', 'Remove effects', 'Duck the effects under the voice', 'Mute music', 'Remove music', 'Loop the music until the end of the voice']) {
    assert.ok(mixer.includes(label) || lane.includes(label), 'the Mixer lane-head control is still there: ' + label);
  }
  assert.equal(/head-square|headSquare|square-btn/i.test(mixer), false, 'the Mixer head has no stray square button');
});

test('the Select all group sits next to the counter and the clip length sits at the right end', () => {
  const row = block(css, '.clip-select-all');
  assert.ok(row.includes('gap: 8px'), 'the row gap must be 8px');
  assert.ok(row.includes('padding-right: calc(var(--clip-actions-w) + 2px)'), 'the row keeps the shared actions padding');
  assert.ok(row.includes('font-size: 12px'), 'the row keeps 12px text');
  assert.ok(row.includes('margin: 0 0 8px;'), 'the row keeps its 8px margin below');

  const label = block(css, '.clip-select-label');
  assert.ok(!label.includes('margin-left: auto'), 'the label no longer carries the auto margin; the length does');
  assert.ok(label.includes('color: var(--muted)'), 'the label keeps its colour');

  const btn = block(css, '.clip-select');
  assert.ok(btn.includes('width: var(--clip-dot-col)'), 'the button keeps its width');
  assert.ok(btn.includes('height: var(--clip-dot-col)'), 'the button keeps its height');
  assert.ok(btn.includes('border-radius: 50%'), 'the button is round');
  assert.ok(!btn.includes('margin-left: auto'), 'the button does not carry the auto margin');

  const length = block(css, '.clip-lane-length');
  assert.ok(length.includes('margin-left: auto'), 'the length is pushed to the right end');
  assert.ok(length.includes('color: var(--accent)'), 'the length is teal');

  const all = clip.indexOf('className="clip-select-all"');
  const count = clip.indexOf('Selected: ', all);
  const labelText = clip.indexOf('>Select all<', count);
  const toggle = clip.indexOf('clip-select', labelText);
  const lengthText = clip.indexOf('clip-lane-length', toggle);
  assert.ok(all > -1 && count > all && labelText > count && toggle > labelText && lengthText > toggle, 'the counter, label, button and length stay in one group in that order');
  assert.ok(clip.slice(all, lengthText).includes('className="clip-select-label"'), 'the label is inside the select-all row');
});