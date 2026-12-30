import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const mixerPanel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const laneHeader = readFileSync(new URL('../src/LaneHeader.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const clipHeadStart = clipEditor.indexOf('<div className="studio-head-group">');
const clipHeadEnd = clipEditor.indexOf(', headSlot) : null}', clipHeadStart);
const clipHead = clipEditor.slice(clipHeadStart, clipHeadEnd);

const mixerHeadStart = mixerPanel.indexOf('<span className="studio-head-group mixer-head-group">');
const mixerHeadEnd = mixerPanel.indexOf(', headSlot) : null}', mixerHeadStart);
const mixerHead = mixerPanel.slice(mixerHeadStart, mixerHeadEnd);

const titlesStart = app.indexOf('className="reader-head-titles"');
const titlesEnd = app.indexOf('studio-head-actions', titlesStart);
const readerTitles = app.slice(titlesStart, titlesEnd);

test('the Text panel head reads Script and the old Text title is gone', () => {
  assert.ok(app.includes('aria-label="Script">Script</span>'), 'the Text panel title must read Script with an aria-label');
  assert.equal(app.includes('<span className="panel-title">Text</span>'), false, 'the old Text title must be gone');
});

test('the clip editor and Mixer heads carry the edit-title and the library head keeps Reader', () => {
  assert.ok(readerTitles.includes('className="edit-title">{editorOpen ? \'Clip editor\' : \'Mixer\'}'), 'one edit-title must choose the mode');
  assert.ok(readerTitles.includes('>Clip editor<') || readerTitles.includes("'Clip editor'"), 'the Clip editor mode title must exist');
  assert.ok(readerTitles.includes("'Mixer'"), 'the Mixer mode title must exist');
  assert.equal(readerTitles.includes('editor-subtitle'), false, 'the Tag Library subtitle is gone from the head');
  assert.equal(readerTitles.includes('editor-subtitle">Script'), false, 'no Script subtitle in the head');
  assert.equal(readerTitles.includes('editor-subtitle">Mixer'), false, 'no Mixer subtitle in the head');
  assert.ok(readerTitles.includes("modelsOpen ? 'Models' : libraryOpen ? 'Tag library' : 'Reader'"), 'the library head reads Tag library through the ternary');
  assert.ok(readerTitles.includes('reader-head-line'), 'the library head keeps the voice-name line');
  assert.ok(!clipHead.includes('>Reader<') && !mixerHead.includes('>Reader<'), 'the editor portals must not carry the Reader word');
  assert.ok(!clipHead.includes('text-panel-collapse') && !mixerHead.includes('text-panel-collapse'), 'no collapse square in the editor portals');
});

test('the editor heads hold Download, Push all and SRT, and the tools live in the lane header', () => {
  const ceDownload = clipHead.indexOf('>Download</button>');
  const cePush = clipHead.indexOf('aria-label="Push all to Blender"');
  const ceSrt = clipHead.indexOf('>SRT</button>');
  assert.ok(ceDownload > -1 && cePush > ceDownload && ceSrt > cePush, 'clip editor head order: Download, Push all, SRT');
  const pushAll = clipHead.slice(clipHead.lastIndexOf('<button', cePush), clipHead.indexOf('</button>', cePush));
  assert.ok(pushAll.includes('data-push-icons="true"'), 'Push all is the icon-only button');
  assert.ok(pushAll.includes('<BlenderIcon />'), 'Push all shows the Blender icon');
  assert.ok(!pushAll.includes('>Push all<'), 'Push all has no visible text');
  assert.ok(!clipHead.includes('icon-btn edit-tool'), 'clip editor head has no tools');
  const toolsAt = clipEditor.indexOf('aria-label="Loop clips"');
  assert.ok(toolsAt > -1, 'the four tools exist in the lane header');
  assert.ok(laneHeader.includes('tools'), 'LaneHeader renders the tool row it is given');
  const mpDownload = mixerHead.indexOf('>Download</button>');
  const mpSrt = mixerHead.indexOf('>SRT</button>');
  const mpPush = mixerHead.indexOf('getClip={getMixWav}');
  const mpTracks = mixerHead.indexOf('aria-label="Push tracks"');
  assert.ok(mpDownload > -1 && mpSrt > mpDownload && mpPush > mpSrt && mpTracks > mpPush, 'Mixer head order: Download, SRT, push mix, push tracks');
  assert.ok(!mixerHead.includes('<ChunkStrip'), 'the Mixer head has no part buttons');
  const rowAt = mixerPanel.indexOf('className="mixer-part-row"');
  const msgAt = mixerPanel.indexOf('className="mixer-message"');
  assert.ok(rowAt > msgAt, 'the part row sits at the bottom, below the status message');
});

test('neither editor head has a Send to Mixer button', () => {
  assert.equal(clipHead.includes('Send to Mixer'), false, 'the clip editor head has no Send to Mixer');
  assert.equal(mixerHead.includes('Send to Mixer'), false, 'the Mixer head has no Send to Mixer');
  assert.ok(clipHead.indexOf('>SRT</button>') > -1, 'the clip editor head still has SRT after Download');
});

test('the Mixer SRT button reads SRT and keeps Export SRT as its accessible name', () => {
  const srtAt = mixerHead.indexOf('>SRT</button>');
  assert.ok(srtAt > -1, 'the Mixer SRT button text must be SRT');
  const buttonStart = mixerHead.lastIndexOf('<button', srtAt);
  const button = mixerHead.slice(buttonStart, srtAt + '</button>'.length);
  assert.ok(button.includes('aria-label="Export SRT"'), 'the SRT button must keep Export SRT as its aria-label');
  assert.equal(button.includes('>Export SRT</button>'), false, 'the visible SRT label must not be Export SRT');
});

test('the shared head button class, the edit title and the 32px dropdown rules exist once', () => {
  assert.equal((css.match(/\.head-btn \{/g) || []).length, 1, 'one head-btn rule');
  assert.ok(css.includes('.head-btn { height: 32px; padding: 0 12px; border-radius: var(--radius, 8px); }'), 'head-btn is 32px with the radius token');
  assert.ok(css.includes('.edit-title { flex: none; font-family: var(--font-ui); font-size: 11px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-faint, #6a7078); white-space: nowrap; }'), 'edit-title uses the small label style');
  for (const group of ['.studio-head-group', '.mixer-head-group']) {
    const rule = css.split('\n').find((l) => l.includes(group + ' {'));
    assert.ok(rule && rule.includes('gap: 8px'), group + ' must use an 8px gap');
  }
  assert.equal((clipEditor.match(/className="head-btn"/g) || []).length, 3, 'clip editor has three head-btn buttons: Download, Push all and SRT');
  assert.equal((mixerPanel.match(/className="head-btn"/g) || []).length, 4, 'Mixer has four head-btn buttons: Download, Push to Blender, Push tracks and SRT');
});