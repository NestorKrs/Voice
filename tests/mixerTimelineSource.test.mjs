import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');

test('MixerPanel imports peaksForRange and buildPeaks from waveformPeaks.js', () => {
  assert.match(panel, /import \{ buildPeaks \} from '\.\/waveformPeaks\.js'/);
  assert.match(draw, /import \{ peaksForRange \} from '\.\/waveformPeaks\.js'/);
  assert.ok(panel.includes('buildPeaks('), 'buildPeaks must be called');
  assert.ok(draw.includes('peaksForRange('), 'peaksForRange must be called');
});

test('MixerPanel draws each lane on a canvas', () => {
  assert.ok(panel.includes("getContext('2d')"), 'a 2d canvas context must be used');
  assert.ok((panel.match(/<canvas /g) || []).length >= 2, 'one canvas per lane');
});

test('the scope is auto-selected and loaded in an effect, once', () => {
  assert.match(panel, /useEffect\(\(\) => \{/);
  assert.ok(panel.includes('attemptedScopeRef'), 'an auto-load guard ref must exist');
  const effect = panel.slice(panel.indexOf('attemptedScopeRef.current === readySig'));
  assert.ok(effect.includes('loadVoiceInto(first)'), 'the first scope must be loaded');
});

test('the new mixer classes exist in MixerPanel.jsx and App.css', () => {
  for (const name of ['mixer-timeline-rows', 'mixer-ruler', 'mixer-track-row', 'mixer-track-head', 'mixer-lane', 'mixer-lane-empty', 'mixer-playhead']) {
    assert.ok(panel.includes(name), name + ' must be used in MixerPanel.jsx');
    assert.ok(css.includes('.' + name + ' {'), name + ' must be defined in App.css');
  }
});

test('the empty voice line is conditional, and there is no music lane empty box', () => {
  assert.ok(panel.includes('{voiceInfo ? null : <div className="mixer-lane-empty">'), 'voice empty hint must be conditional');
  assert.equal(panel.includes('{musicInfo ? null'), false, 'there is no music lane empty hint');
  assert.equal(panel.includes('ref={musicCanvasRef}'), false, 'there is no music canvas');
  assert.ok(panel.includes('Drop audio on any track'), 'the empty state hint exists once');
});

test('MixerPanel.jsx still has no fetch, speak or requestSpeech', () => {
  assert.ok(!panel.includes('fetch('), 'no fetch');
  assert.ok(!/\bspeak\b/.test(panel), 'no speak');
  assert.ok(!panel.includes('requestSpeech'), 'no requestSpeech');
});

test('exactly one mixer-timeline-rows container holds the ruler and the voice canvas, and the toolbar follows the lanes', () => {
  const hits = panel.match(/className="mixer-timeline-rows"/g) || [];
  assert.equal(hits.length, 1, 'expected one mixer-timeline-rows container');
  const rows = panel.indexOf('className="mixer-timeline-rows"');
  const ruler = panel.indexOf('className="mixer-ruler edit-ruler"');
  const clipTimeRow = panel.indexOf('className="clip-time-row"');
  const voice = panel.indexOf('ref={voiceCanvasRef}');
  const mixRow = panel.indexOf('className="mixer-mix-row"');
  assert.ok(rows < ruler && rows < voice, 'ruler and the voice wave must be inside the timeline rows');
  assert.ok(clipTimeRow < ruler && ruler < voice, 'clip-time-row must be before ruler and before the lane');
  assert.ok(mixRow > -1 && voice < mixRow, 'the toolbar row must come after the lanes');
  assert.equal(panel.includes('ref={musicCanvasRef}'), false, 'no music canvas in the rows');
});

test('the playhead position comes from secToX over the view', () => {
  const lines = panel.split('\n').filter((l) => l.includes('className="mixer-playhead"'));
  assert.ok(lines.length >= 1, 'expected at least one playhead');
  for (const line of lines) {
    assert.match(line, /playheadLeft/);
  }
  assert.match(panel, /secToX\(position, 100\) \+ '%'/);
});

test('no hard-coded gutter pixel constant remains', () => {
  assert.equal(/laneWidth|GUTTER|gutterPx/.test(panel), false, 'no gutter constant');
  assert.ok(css.includes('.mixer-timeline-rows { position: relative;'), 'the timeline rows are the positioned container');
  assert.ok(css.includes('grid-template-columns: var(--lane-head-w)'), 'the header column uses the lane head variable');
});