import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = (relative) => readFileSync(join(here, '..', relative), 'utf8');

const panel = read('src/MixerPanel.jsx');
const app = read('src/App.jsx');
const session = read('src/mixSession.js');

const FIELDS = [
  'scope', 'voiceInfo', 'params', 'history', 'clips', 'buffers', 'tracks',
  'voice', 'range', 'loopPlay', 'mixView',
  'videoFile', 'videoName', 'videoDuration', 'videoOffset', 'videoMuted', 'videoVolume', 'videoAudioRemoved',
  'position',
];

const liveStart = panel.indexOf('liveRef.current = {');
assert.ok(liveStart >= 0, 'liveRef assignment missing');
const liveEnd = panel.indexOf('\n  };', liveStart);
assert.ok(liveEnd > liveStart, 'liveRef block end missing');
const liveBlock = panel.slice(liveStart, liveEnd);

test('every session field is restored from the snapshot and carried in liveRef', () => {
  for (const field of FIELDS) {
    assert.ok(panel.includes('restoredSnapshot.' + field), field + ' missing from the restore');
    assert.ok(liveBlock.includes(field + ':') || liveBlock.includes(field + ','), field + ' missing from liveRef');
  }
});

test('the restore happens once at mount, not in an effect', () => {
  assert.ok(panel.includes('readSnapshot(sessionRef.current)'));
  assert.ok(panel.includes('if (restoredRef.current === undefined)'));
  assert.ok(panel.includes('if (restoredSnapshot && restoredSnapshot.voiceInfo) return undefined;'), 'auto-scope effect skips only a restored voice');
});

test('the unmount cleanup snapshots liveRef into the session ref', () => {
  assert.ok(panel.includes('takeSnapshot(liveRef.current)'));
  assert.ok(panel.includes('if (sessionRef) sessionRef.current = takeSnapshot'));
});

test('App clears the session on new text, a file drop and a pushed clip', () => {
  const clears = app.split('mixerSessionRef.current = null;').length - 1;
  assert.equal(clears, 3, 'expected exactly three clears, found ' + clears);
  assert.ok(app.includes('mixerSessionRef.current = null;\n    closeClipEditor();\n    openMixer(true);'), 'the push path must clear the session and open the Mixer');
  assert.ok(app.includes('sessionRef={mixerSessionRef}'));
  assert.ok(app.includes('const mixerSessionRef = useRef(null);'));
});

test('mixSession.js never touches storage', () => {
  assert.equal(/localStorage|indexedDB/i.test(session), false);
  assert.ok(session.includes('SESSION_FIELDS'));
});