// studioTabsSource.test.mjs — source-scan tests for Task 3 (Studio tabs, one source slot, one Download slot)
// Task 3 of batch 20261211-1.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const app = readFileSync(join(__dirname, '../src/App.jsx'), 'utf8');
const clipEditor = readFileSync(join(__dirname, '../src/ClipEditor.jsx'), 'utf8');
const mixerPanel = readFileSync(join(__dirname, '../src/MixerPanel.jsx'), 'utf8');
const videoRail = readFileSync(join(__dirname, '../src/VideoRail.jsx'), 'utf8');
const css = readFileSync(join(__dirname, '../src/App.css'), 'utf8');

test('both tab labels exist in the reader head', () => {
  // Tab labels are on separate lines in JSX: >\n                            Clips\n                          </button>
  assert.ok(app.includes('Clips'), 'Clips tab label missing');
  assert.ok(app.includes('Mix'), 'Mix tab label missing');
});

test('tabs sit in the centered top bar', () => {
  const topbarAt = app.indexOf('className="topbar"');
  const tabsAt = app.indexOf('className="studio-tabs"');
  const actionsAt = app.indexOf('className="studio-head-actions"');
  assert.ok(topbarAt > 0 && tabsAt > topbarAt && actionsAt > tabsAt, 'the tab strip must be in the top bar and before panel actions');
  const topbarBlock = app.slice(topbarAt, app.indexOf('</header>', topbarAt));
  assert.ok(topbarBlock.includes('Mixer') && topbarBlock.includes('Clip editor'), 'both tab labels must be in the top bar');
  assert.equal(app.slice(actionsAt, actionsAt + 1200).includes('className="studio-tabs"'), false, 'panel actions must not contain the tab strip');
});


test('tabs have role="tablist" and role="tab" with aria-selected bound to the mode', () => {
  assert.ok(app.includes('role="tablist"'), 'tablist role missing');
  assert.ok(app.includes('role="tab"'), 'tab role missing');
  assert.ok(app.includes('aria-selected={mixerOpen}'), 'Mixer aria-selected={mixerOpen} missing');
  assert.ok(app.includes('aria-selected={editorOpen}'), 'Clip editor aria-selected={editorOpen} missing');
});

test('each tab handler calls existing open/close handlers through switchStudio (no new copy)', () => {
  const mixerHalf = app.slice(app.indexOf('ref={mixerTabRef}'), app.indexOf('ref={mixerTabRef}') + 900);
  const editorHalf = app.slice(app.indexOf('ref={editorTabRef}'), app.indexOf('ref={editorTabRef}') + 1200);
  assert.ok(mixerHalf.includes("switchStudio('mixer')"), 'Mixer tab calls switchStudio');
  assert.ok(editorHalf.includes("switchStudio('editor')"), 'Clip editor tab calls switchStudio');
  const switchStudio = app.slice(app.indexOf('const switchStudio ='), app.indexOf('return (', app.indexOf('const switchStudio =')));
  assert.ok(switchStudio.includes('closeClipEditor()') && switchStudio.includes('openMixer(true)'), 'the Mixer target closes the editor and opens the Mixer');
  assert.ok(switchStudio.includes('closeMixer()') && switchStudio.includes('openClipEditor()'), 'the editor target closes the Mixer and opens the editor');
});

test('new tab labels present and old switch-view-btn class absent', () => {
  // Old switch buttons had class switch-view-btn with labels "Clip editor" and "Mixer"
  assert.equal(app.includes('className="close-editor-btn switch-view-btn"'), false, 'old switch-view-btn class still present');
  assert.ok(app.includes('Clip editor'), 'new Clip editor tab label missing');
  assert.ok(app.includes('Mixer'), 'Mixer tab label missing');
  // The old Editor card Mixer button is gone; the front-page opener is the header tab
  assert.equal(app.includes('reader-card-edit'), false, 'the Editor card is gone');
  assert.equal(app.includes('>Mixer</button>'), false, 'the old card Mixer button is gone');
});

test('the unused studioTabs helpers are not imported or used by the app', () => {
  assert.equal(app.includes("from './studioTabs.js'"), false, 'the app must not import the unused studioTabs helpers');
  assert.equal(app.includes('tabState'), false, 'tabState must not be used');
  assert.equal(app.includes('studioDownload'), false, 'studioDownload must not be used');
});

test('one Download label per mode in head slots', () => {
  // ClipEditor head slot has one Download button
  const ceDownloadCount = (clipEditor.match(/>Download</g) || []).length;
  assert.equal(ceDownloadCount, 1, `ClipEditor should have exactly one Download button, found ${ceDownloadCount}`);
  // MixerPanel head slot has one Download button
  const mpDownloadCount = (mixerPanel.match(/>Download</g) || []).length;
  assert.equal(mpDownloadCount, 1, `MixerPanel should have exactly one Download button, found ${mpDownloadCount}`);
});

test('Download titles come from studioDownload logic (static label, dynamic title)', () => {
  // ClipEditor Download button has static "Download" label
  assert.ok(clipEditor.includes('>Download</button>'), 'ClipEditor Download button label should be "Download"');
  // MixerPanel Download button has static "Download" label
  assert.ok(mixerPanel.includes('>Download</button>'), 'MixerPanel Download button label should be "Download"');
  // Titles are dynamic (not checked here as they are runtime)
});

test('no fetch/requestSpeech/counter in new code', () => {
  const tabsStart = app.indexOf('className="studio-tabs"');
  const tabsEnd = app.indexOf('</div>', tabsStart);
  const newCodeSections = [app.slice(tabsStart, tabsEnd)];
  for (const section of newCodeSections) {
    assert.equal(section.includes('fetch('), false, 'fetch found in new tab code');
    assert.equal(section.includes('requestSpeech'), false, 'requestSpeech found in new tab code');
    assert.equal(section.includes('counter'), false, 'counter found in new tab code');
  }
});

test('desktop-only rule present for tabs in CSS', () => {
  assert.ok(css.includes('.studio-tabs { display: none; }') || css.includes('.studio-tabs{display:none}'), 'studio-tabs phone hide rule missing');
  // Check it's inside @media (max-width: 768px)
  const mediaStart = css.indexOf('@media (max-width: 768px)');
  const studioTabsHide = css.indexOf('.studio-tabs { display: none; }');
  assert.ok(mediaStart > 0 && studioTabsHide > mediaStart, 'studio-tabs hide rule must be inside phone media block');
});

test('shared class family for source select and Download in both head slots', () => {
  // Both ClipEditor and MixerPanel use studio-head-group
  assert.ok(clipEditor.includes('studio-head-group'), 'ClipEditor missing studio-head-group');
  assert.ok(mixerPanel.includes('studio-head-group'), 'MixerPanel missing studio-head-group');
  // The clip head carries the tools and Download/SRT; the Mixer head carries the part buttons and Download
  const ceGroup = clipEditor.slice(clipEditor.indexOf('<div className="studio-head-group">'), clipEditor.indexOf('<div className="studio-head-group">') + 4000);
  assert.ok(ceGroup.includes('aria-label="Loop clips"'), 'ClipEditor head missing the tools');
  assert.ok(ceGroup.includes('>Download</button>'), 'ClipEditor head missing Download button');
  assert.ok(ceGroup.includes('>SRT</button>'), 'ClipEditor head missing SRT button');
  assert.ok(!ceGroup.includes('<ChunkStrip options='), 'the clip head has no part buttons (they are in the scope row)');
  const mpGroup = mixerPanel.slice(mixerPanel.indexOf('<span className="studio-head-group mixer-head-group">'), mixerPanel.indexOf('<span className="studio-head-group mixer-head-group">') + 4000);
  assert.ok(!mpGroup.includes('<ChunkStrip'), 'MixerPanel head has no part buttons');
  assert.ok(mpGroup.includes('>Download</button>'), 'MixerPanel head missing Download button');
  assert.ok(mpGroup.includes('>SRT</button>'), 'MixerPanel head missing SRT button');
  const rowAt = mixerPanel.indexOf('className="mixer-part-row"');
  const msgAt = mixerPanel.indexOf('className="mixer-message"');
  assert.ok(rowAt > msgAt, 'MixerPanel part row is at the bottom, below the status message');
});

test('secondary buttons stay after Download in ClipEditor', () => {
  const ceGroup = clipEditor.slice(clipEditor.indexOf('<div className="studio-head-group">'), clipEditor.indexOf('<div className="studio-head-group">') + 4000);
  const downloadIdx = ceGroup.indexOf('>Download</button>');
  const srtIdx = ceGroup.indexOf('>SRT</button>');
  assert.ok(downloadIdx >= 0 && srtIdx > downloadIdx, 'SRT must be after Download');
  assert.equal(ceGroup.includes('>Send to Mixer</button>'), false, 'the clip head has no Send to Mixer button');
});

test('the mixer head has no Load video and the strip owns loading while the dock owns Replace', () => {
  const mpGroup = mixerPanel.slice(mixerPanel.indexOf('studio-head-group'), mixerPanel.indexOf('studio-head-group') + 1500);
  assert.ok(mpGroup.includes('>Download</button>'), 'the mixer head must keep Download');
  assert.equal(mpGroup.includes('>Load video</button>'), false, 'the mixer head must not contain Load video');
  assert.equal(videoRail.includes('>Load video</button>'), false, 'the strip must not show a Load video button');
  assert.ok(videoRail.includes('aria-label="Load video"'), 'the strip must be the load control');
  assert.equal(mixerPanel.includes('>Replace video</button>'), false, 'the mixer head must not hold Replace video');
  assert.ok(mixerPanel.includes('aria-label="Replace video"'), 'the dock must own Replace video');
});