import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the track and VIDEO headers each end in one mixer-lane-buttons row', () => {
  // The six track rows share one tools template, so the source has two row
  // elements: the track template (renders six) and the VIDEO row (renders one).
  assert.equal((panel.match(/className="mixer-lane-buttons"/g) || []).length, 2, 'track template + VIDEO row');
  assert.equal(panel.includes('mixer-head-actions'), false, 'the old loose-row class is gone from the markup');
});

test('the CSS rule for the header tools pins the row to the bottom of its header cell', () => {
  const at = css.indexOf('.mixer-lane-buttons { flex: none;');
  assert.ok(at >= 0, 'the header tools rule exists');
  const end = css.indexOf('}', at);
  const rule = css.slice(at, end);
  for (const decl of ['display: flex', 'flex-wrap: wrap', 'gap: 8px', 'margin-top: auto', 'align-items: center']) {
    assert.ok(rule.includes(decl), 'missing ' + decl);
  }
  const gridAt = css.indexOf('.mixer-lane-buttons { grid-column: 1;');
  assert.ok(gridAt >= 0, 'the lane grid placement rule still exists');
  const gridEnd = css.indexOf('}', gridAt);
  const grid = css.slice(gridAt, gridEnd);
  assert.ok(grid.includes('grid-column: 1') && grid.includes('grid-row: 2'), 'the lane row keeps its grid placement');
  assert.equal(css.includes('.mixer-head-actions'), false, 'the old loose-row rule is gone');
});

test('Voice has no button row while the six tracks and VIDEO do, with their own buttons', () => {
  const voiceAt = panel.indexOf('label="VOICE"');
  const trackTemplateAt = panel.indexOf('className="mixer-lane-buttons"');
  const videoAt = panel.indexOf('mixer-video-track');
  assert.ok(voiceAt > -1 && trackTemplateAt > voiceAt && videoAt > trackTemplateAt, 'the VOICE header comes before the track template, which comes before VIDEO');
  const voice = panel.slice(voiceAt, trackTemplateAt);
  assert.equal(voice.includes('mixer-lane-buttons'), false, 'Voice renders no empty row');
  const track = panel.slice(trackTemplateAt, videoAt);
  assert.equal((track.match(/className="mixer-lane-buttons"/g) || []).length, 1, 'the track template has one row');
  assert.ok(track.includes('Duck track') && track.includes('Loop track'), 'track buttons');
  const video = panel.slice(videoAt);
  assert.equal((video.match(/className="mixer-lane-buttons"/g) || []).length, 1, 'VIDEO one row');
  assert.ok(video.includes('Remove video') && video.includes('Duck video') && video.includes('Loop video') && video.includes('Replace video'), 'VIDEO buttons');
});