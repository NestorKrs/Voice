import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const mixer = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

function handlerBody() {
  const start = mixer.indexOf('const onDownloadMix =');
  assert.ok(start >= 0, 'onDownloadMix definition found');
  const end = mixer.indexOf('const resetMusicTrim', start);
  assert.ok(end > start, 'handler slice end found');
  return mixer.slice(start, end);
}

test('Download button exists in the head group with the exact titles and no Choose File button', () => {
  assert.ok(mixer.includes('>Download</button>'));
  assert.ok(mixer.includes("'No voice audio to mix.'"));
  assert.ok(mixer.includes("'Mixing...'"));
  assert.ok(!mixer.includes("'Download the mix as WAV'"));
  assert.ok(!mixer.includes("'Download the mix as MP3'"));
  assert.ok(mixer.includes('disabled={Boolean(mixExportDisabledReason)}'));
  assert.ok(mixer.includes('title={mixExportDisabledReason || undefined}'));
  assert.equal(mixer.includes('>Choose File</button>'), false, 'the Choose File button must be gone');
});

test('Download carries the same classNames as the clip editor head download button (head-btn)', () => {
  const mixAt = mixer.indexOf('>Download</button>');
  const mixTag = mixer.slice(mixer.lastIndexOf('<button', mixAt), mixAt);
  assert.ok(mixTag.includes('className="head-btn"'), mixTag);
  const clipAt = clipEditor.indexOf('>Download</button>');
  assert.ok(clipAt >= 0);
  const clipTag = clipEditor.slice(clipEditor.lastIndexOf('<button', clipAt), clipAt);
  assert.ok(clipTag.includes('className="head-btn"'), clipTag);
  // The shared head-btn class styles it; the group rule provides the layout.
  assert.ok(css.includes('.head-btn {'));
  assert.ok(css.includes('.mixer-head-group button'));
});

test('click handler calls the save dialog before the first await and renders from the live sources', () => {
  const body = handlerBody();
  const saveAt = body.indexOf('saveFile(');
  const awaitAt = body.indexOf('await ');
  assert.ok(saveAt >= 0 && awaitAt >= 0);
  assert.ok(saveAt < awaitAt, `save at ${saveAt}, await at ${awaitAt}`);
  assert.ok(body.includes('await new Promise((resolve) => setTimeout(resolve, 0))'));
  assert.ok(body.includes('items: buildClipItems()'), 'the export passes the clip items');
  assert.ok(body.includes('tracks: buildClipTracks()'), 'the export passes the clip tracks');
  assert.ok(body.includes('videoDuckEnv: params.videoDuck ? getVoiceDuckEnv() : null'), 'the export passes the video duck envelope');
  assert.ok(body.includes('video: mixVideo') && body.includes('totalSec,'), 'the export passes the video and the voice/range length');
  assert.ok(mixer.indexOf('const buildClipItems') > -1 && mixer.indexOf('const onDownloadMix') > mixer.indexOf('const buildClipItems'), 'the clip builder is defined before the export');
  const ensureStart = mixer.indexOf('const getVoiceDuckEnv =');
  const ensureEnd = mixer.indexOf('const mixFormat', ensureStart);
  assert.ok(mixer.slice(ensureStart, ensureEnd).includes('duckEnvRef.current'));
  assert.equal(mixer.includes('music: getMixMusic()'), false, 'the export no longer builds a separate music argument');
});

test('cancel branch relies on the shared helper Save cancelled log and shows no strip message', () => {
  const saveStart = app.indexOf('const saveClipFile =');
  const saveEnd = app.indexOf('const clipExportDeps =', saveStart);
  assert.ok(app.slice(saveStart, saveEnd).includes("logEvent('Save cancelled')"));
  const body = handlerBody();
  assert.ok(body.includes('ok === null'));
  assert.ok(body.includes("'Save cancelled'"));
  assert.ok(body.includes("'Mixer export saved: '"));
});

test('export handler makes no speech request', () => {
  const body = handlerBody();
  assert.ok(!body.includes('requestSpeech'));
  assert.ok(!body.includes('speak('));
  assert.ok(!body.includes('counter'));
});

test('App.jsx forwards saveFile and downloadFormat to the MixerPanel element only', () => {
  const at = app.indexOf('<MixerPanel');
  const element = app.slice(at, app.indexOf('/>', at));
  assert.ok(element.includes('saveFile={saveClipFile}'), element);
  assert.ok(element.includes("downloadFormat={settings.downloadFormat === 'wav' ? 'wav' : 'mp3'}"), element);
  assert.ok(element.includes('logEvent={logEvent}'), element);
});
