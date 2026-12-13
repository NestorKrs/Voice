import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, '..', 'src', p), 'utf8');

test('the SRT export lives in the video dock actions row, not in VideoRail itself', () => {
  const v = read('VideoRail.jsx');
  assert.equal(v.includes('Export SRT'), false, 'VideoRail must not show the Export SRT button');
  assert.equal(v.includes('onExportSrt'), false, 'VideoRail must not take an export handler');
  const m = read('MixerPanel.jsx');
  assert.ok(m.includes('mixer-video-dock-actions'), 'the panel must render the dock actions row');
  const actionsAt = m.indexOf('mixer-video-dock-actions');
  const exportAt = m.indexOf('Export the voice captions as an SRT file', actionsAt);
  assert.ok(exportAt > actionsAt, 'the Export SRT button must be inside the dock actions row');
  assert.match(
    m,
    /<button type="button" className="video-rail-action" title="Export the voice captions as an SRT file" onClick=\{onExportVideoSrt\}>Export SRT<\/button>/
  );
});

test('MixerPanel exports the voice captions as an SRT through buildSrt and saveFile', () => {
  const m = read('MixerPanel.jsx');
  assert.match(m, /import \{ buildSrt \} from '\.\/srt\.js'/);
  assert.match(m, /const onExportVideoSrt = \(\) => \{/);
  assert.match(m, /const segments = captionSegmentsRef\.current;/);
  assert.match(m, /No voice caption to export yet\./);
  assert.match(m, /buildSrt\(segments\.map/);
  assert.match(m, /saveFile\(base \+ '\.srt', 'text\/srt'/);
  assert.match(m, /Mixer video SRT saved/);
});