import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, '..', 'src', p), 'utf8');

test('VideoRail shows an Export SRT button disabled until a video is loaded', () => {
  const v = read('VideoRail.jsx');
  assert.match(
    v,
    /<button type="button" className="video-rail-action" disabled=\{!canExportSrt\} title=\{canExportSrt \? 'Export the voice captions as an SRT file' : 'Load a video first\.'\} onClick=\{onExportSrt\}>Export SRT<\/button>/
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