import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, '..', 'src', p), 'utf8');

test('the SRT export lives in the Mixer header between Download and Close, not in VideoRail or the dock', () => {
  const v = read('VideoRail.jsx');
  assert.equal(v.includes('Export SRT'), false, 'VideoRail must not show the Export SRT button');
  assert.equal(v.includes('onExportSrt'), false, 'VideoRail must not take an export handler');
  const m = read('MixerPanel.jsx');
  assert.equal(m.includes('mixer-video-dock-actions'), false, 'the dock actions row must be gone');
  const downloadAt = m.indexOf('onClick={onDownloadMix}>Download</button>');
  assert.ok(downloadAt > -1, 'the header Download button must exist');
  const exportAt = m.indexOf('Export the voice captions as an SRT file', downloadAt);
  assert.ok(exportAt > downloadAt, 'the Export SRT button must follow Download in the header portal');
  assert.ok(exportAt < m.indexOf(', headSlot)', exportAt), 'the Export SRT button must be inside the header portal (before Close in the App head)');
  const dockAt = m.indexOf("className={'mixer-video-dock'");
  assert.equal(m.slice(dockAt, m.indexOf('mixer-message', dockAt)).includes('Export SRT'), false, 'the dock must not hold Export SRT');
  const buttonStart = m.lastIndexOf('<button', exportAt);
  const buttonEnd = m.indexOf('</button>', exportAt) + '</button>'.length;
  const button = m.slice(buttonStart, buttonEnd);
  assert.ok(button.includes("disabled={srtReason !== ''}"), 'the SRT button must be disabled by the exact reason');
  assert.ok(button.includes("title={srtReason !== '' ? srtReason : 'Export the voice captions as an SRT file'}"), 'the disabled title must be the exact reason');
  assert.equal(button.includes('No voice caption to export yet.'), false, 'the old generic reason must be gone');
  assert.ok(button.includes('onClick={onExportVideoSrt}'), 'the SRT button must call the panel handler');
  assert.ok(button.includes('aria-label="Export SRT"'), 'the SRT button must keep Export SRT as its aria-label');
  assert.ok(button.includes('>SRT</button>'), 'the visible SRT label must be SRT');
});

test('MixerPanel exports the voice captions as an SRT through the mixer cue builder and saveFile', () => {
  const m = read('MixerPanel.jsx');
  assert.ok(m.includes("import { buildMixerCues, buildMixerSrt, srtUnavailableReason } from './srt.js'"), 'the export must use the mixer cue builder and the reason helper');
  assert.ok(m.includes('const onExportVideoSrt = () => {'));
  assert.ok(m.includes('const segments = captionSegmentsRef.current;'));
  const srt = read('srt.js');
  assert.ok(srt.includes('No voice audio to export yet.'), 'the absent-audio reason must exist');
  assert.ok(srt.includes('No voice text to export yet.'), 'the absent-text reason must exist');
  assert.ok(srt.includes('No voice audio or text to export yet.'), 'the combined reason must exist');
  assert.equal(m.includes('No voice caption to export yet.'), false, 'the old generic reason must be gone');
  assert.ok(m.includes('const cues = buildMixerCues(segments);'), 'the cues must be normalized first');
  assert.ok(m.includes('const estimated = segments.filter((s) => s.estimated).length;'), 'the log must report estimated cues');
  assert.ok(m.includes('buildMixerSrt(segments)'), 'the SRT must use the shared builder with mixer cues');
  assert.ok(m.includes("saveFile(base + '.srt', 'text/srt'"));
  assert.ok(m.includes('Mixer video SRT saved: ' + "' + cues.length"), 'the log must report the saved cue count');
  const handlerAt = m.indexOf('const onExportVideoSrt = () => {');
  const saveAt = m.indexOf('const saved = saveFile', handlerAt);
  assert.ok(saveAt > handlerAt, 'the save call must be in the handler');
  assert.equal(/await /.test(m.slice(handlerAt, saveAt)), false, 'the save dialog must open before the first await');
});

test('the SRT handler shows the exact unavailable reason before saving', () => {
  const m = read('MixerPanel.jsx');
  const handlerAt = m.indexOf('const onExportVideoSrt = () => {');
  assert.ok(handlerAt > -1, 'the SRT handler must exist');
  const saveAt = m.indexOf('const saved = saveFile', handlerAt);
  assert.ok(saveAt > handlerAt, 'the save call must follow the reason guard');
  const handler = m.slice(handlerAt, saveAt);
  assert.ok(handler.includes('if (srtReason)'), 'the reason must gate the handler');
  assert.ok(handler.includes('showStatus(srtReason, true)'), 'the reason must be shown');
  assert.ok(handler.includes("logEvent('Export SRT failed: ' + srtReason)"), 'the log must carry the reason');
  assert.equal(/await /.test(handler), false, 'the save dialog must open before the first await');
});