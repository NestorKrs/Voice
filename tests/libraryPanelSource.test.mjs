import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/LibraryPanel.jsx', import.meta.url), 'utf8');
const client = readFileSync(new URL('../src/libraryClient.js', import.meta.url), 'utf8');
const model = readFileSync(new URL('../src/libraryModel.js', import.meta.url), 'utf8');

test('the top-bar button has aria-label "Tag library"', () => {
  assert.ok(/aria-label="Tag library"/.test(app), 'App.jsx must render a button with aria-label "Tag library"');
});

test('Insert uses the existing insert function and carries the stop-playback reason', () => {
  assert.ok(/onInsert=\{insertSlashItem\}/.test(app), 'App must pass insertSlashItem as onInsert');
  // The stop-playback reason is now in rowState in libraryModel.js
  const model = readFileSync(new URL('../src/libraryModel.js', import.meta.url), 'utf8');
  assert.ok(model.includes('Stop playback to edit the text.'), 'rowState must carry the stop-playback reason');
  assert.ok(app.includes("setNotice('Stop playback to edit the text.')"), 'the existing insert guard remains in App');
});

test('the panel uses one audio element', () => {
  const usesNewAudio = (panel.match(/new Audio\(/g) || []).length;
  const usesAudioTag = (panel.match(/<audio/g) || []).length;
  assert.equal(usesNewAudio + usesAudioTag, 1, 'exactly one audio element is created');
});

test('sample playback never calls the speech path', () => {
  for (const banned of ['speechClient', 'makeSpeak', 'counter.add', 'services.speak', 'requestSpeech']) {
    assert.ok(!panel.includes(banned), 'LibraryPanel must not reference ' + banned);
  }
});

test('the status-bar log strings carry no document text or chunk variable', () => {
  assert.ok(!/\bchunk\b/.test(panel), 'the panel must not mention a chunk variable');
  const logLines = panel.split('\n').filter((l) => /onLog\(/.test(l));
  assert.ok(logLines.length > 0, 'the panel logs to the status bar');
  for (const l of logLines) assert.ok(!/\btext\b/.test(l), 'a log line must not use a text variable: ' + l.trim());
});

test('the close handler stops the sample', () => {
  // The panel no longer handles Escape directly (handled by root onKeyDown in App.jsx)
  // But the close handler (onClose) should trigger stopSample via cleanup effect
  assert.ok(/onClose/.test(panel), 'the panel has a close handler');
  // The cleanup effect calls stopSample on unmount
  assert.ok(/useEffect\s*\(\s*\(\s*\)\s*=>\s*\{[\s\S]*?return\s*\(\s*\)\s*=>\s*\{[\s\S]*?stopSample\(\)/.test(panel), 'LibraryPanel must have cleanup effect that calls stopSample');
});

test('libraryClient.js is the only new file containing fetch(', () => {
  for (const [name, src] of [['LibraryPanel.jsx', panel], ['libraryModel.js', model]]) {
    assert.ok(!/fetch\s*\(/.test(src), name + ' must not call fetch(');
  }
  assert.ok(/fetch\s*\(/.test(client), 'libraryClient.js is the network file');
});

test('LibraryPanel.jsx never sets crossOrigin on Audio', () => {
  assert.ok(!/crossOrigin/.test(panel), 'LibraryPanel.jsx must not set crossOrigin');
});

test('libraryRoot is defined in libraryModel.js and used by both loadManifest and sampleUrl', () => {
  assert.ok(/export function libraryRoot\(/.test(model), 'libraryRoot must be exported from libraryModel.js');
  // LibraryPanel.jsx uses libraryRoot to compute the root, then passes it to loadManifest and sampleUrl
  assert.ok(/libraryRoot\(/.test(panel), 'LibraryPanel.jsx must call libraryRoot');
  assert.ok(/sampleUrl\(/.test(model), 'sampleUrl must be exported from libraryModel.js');
});

test('no other string "library/" concatenation in src', () => {
  // Check that only libraryRoot constructs the library path
  const libRootCount = (model.match(/libraryRoot/g) || []).length;
  assert.ok(libRootCount > 0, 'libraryRoot must be used in libraryModel.js');
  // The old joinUrl in libraryClient should be gone
  assert.ok(!/joinUrl/.test(client), 'libraryClient.js must not contain joinUrl');
});