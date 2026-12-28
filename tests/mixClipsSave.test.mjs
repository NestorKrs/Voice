import test from 'node:test';
import assert from 'node:assert/strict';

import { migrateSaved, WARN_EFFECTS_NOT_SAVED, WARN_MUSIC_NOT_SAVED } from '../src/mixClipsSave.js';
import { normalizeClip } from '../src/mixClips.js';
import { packRows } from '../src/mixSfx.js';

const fakeFile = (name, size) => ({ name, size, arrayBuffer: async () => new ArrayBuffer(size) });

const v1Record = () => ({
  version: 1,
  scope: 'parts',
  voiceInfo: { name: 'voice' },
  musicInfo: { name: 'music' },
  musicTrim: { startSec: 1.5, endSec: 42.5 },
  params: {
    voiceGain: 0.8,
    musicGain: 0.7,
    musicStartSec: 3,
    loop: true,
    fadeInSec: 0.5,
    fadeOutSec: 1.5,
    duck: true,
    videoDuck: true,
  },
  history: [{ present: {} }],
  sfxClips: [
    {
      id: 'sfx-1', name: 'whoosh', offsetSec: 2, trimStartSec: 0.5, trimEndSec: 3.5,
      gain: 0.8, fadeInSec: 0.2, fadeOutSec: 0.3, loop: false, fullSec: 4,
    },
    {
      id: 'sfx-2', name: 'ride', offsetSec: 3, trimStartSec: 0, trimEndSec: 5,
      gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: true, fullSec: 5,
    },
  ],
  sfxBuffers: new Map([['sfx-1', {}]]),
  voice: null,
  music: null,
  musicFile: fakeFile('music.mp3', 1000),
  range: { inSec: 0, outSec: 50 },
  loopPlay: false,
  browserOpen: true,
  mixView: { zoom: 1, pan: 0 },
  sfxMasterGain: 0.6,
  sfxDuck: true,
  videoFile: null,
  videoName: '',
  videoDuration: 0,
  videoOffset: 0,
  videoMuted: false,
  videoVolume: 1,
  videoAudioRemoved: false,
  position: 12,
  blockOffsets: [0, 1],
  hadVideo: false,
  hadEffects: true,
  pushedClips: null,
});

test('migrateSaved maps a v1 record: music on track 1, effects on 2/3 by packRows', () => {
  const raw = v1Record();
  const out = migrateSaved(raw);
  assert.equal(out === null, false);
  const music = out.values.items.find((clip) => clip.id === 'music');
  assert.ok(music);
  assert.equal(music.track, 1);
  assert.equal(music.offsetSec, 3);
  assert.equal(music.trimStartSec, 1.5);
  assert.equal(music.trimEndSec, 42.5);
  assert.equal(music.gain, 1);
  assert.equal(music.fadeInSec, 0.5);
  assert.equal(music.fadeOutSec, 1.5);
  assert.equal(music.loop, true);
  assert.equal(music.duck, true);
  assert.equal(music.fullSec, 42.5);
  assert.equal(music.sourceId, 'music');

  const effects = out.values.items.filter((clip) => clip.id !== 'music');
  assert.equal(effects.length, 2);
  const { rows } = packRows(effects);
  assert.deepEqual(effects.map((clip) => clip.track), rows.map((row) => row + 2));
  assert.deepEqual(effects.map((clip) => clip.track), [2, 3]);

  assert.equal(out.values.tracks[0].volume, 0.7);
  assert.equal(out.values.tracks[1].volume, 0.6);
  assert.equal(out.values.tracks[2].volume, 0.6);
  assert.equal(out.values.tracks[3].volume, 1);
});

test('migrateSaved keeps every effect offset trim fade gain loop and duck and the old lane duck', () => {
  const out = migrateSaved(v1Record());
  const byId = new Map(out.values.items.map((clip) => [clip.id, clip]));
  const first = byId.get('sfx-1');
  const second = byId.get('sfx-2');
  assert.equal(first.offsetSec, 2);
  assert.equal(first.trimStartSec, 0.5);
  assert.equal(first.trimEndSec, 3.5);
  assert.equal(first.gain, 0.8);
  assert.equal(first.fadeInSec, 0.2);
  assert.equal(first.fadeOutSec, 0.3);
  assert.equal(first.loop, false);
  assert.equal(first.duck, true);
  assert.equal(first.fullSec, 4);

  assert.equal(second.offsetSec, 3);
  assert.equal(second.trimStartSec, 0);
  assert.equal(second.trimEndSec, 5);
  assert.equal(second.gain, 1);
  assert.equal(second.fadeInSec, 0);
  assert.equal(second.fadeOutSec, 0);
  assert.equal(second.loop, true);
  assert.equal(second.duck, true);
  assert.equal(second.fullSec, 5);
});

test('migrateSaved keys only the music file in v1 and warns about the missing effects', () => {
  const raw = v1Record();
  const out = migrateSaved(raw);
  assert.deepEqual(Object.keys(out.files), ['music']);
  assert.equal(out.files.music, raw.musicFile);
  assert.ok(out.warnings.includes(WARN_EFFECTS_NOT_SAVED));
  assert.ok(!out.warnings.includes(WARN_MUSIC_NOT_SAVED));
  assert.equal(out.values.items.some((clip) => clip.id === 'sfx-1' && out.files['sfx-1']), false);
});

test('migrateSaved keeps voiceGain and videoDuck as settings and drops session-only fields', () => {
  const out = migrateSaved(v1Record());
  assert.equal(out.values.voiceGain, 0.8);
  assert.equal(out.values.videoDuck, true);
  assert.equal(out.values.hadEffects, true);
  assert.equal(out.values.hadVideo, false);
  assert.equal(out.values.range.outSec, 50);
  assert.equal(out.values.mixView.zoom, 1);
  assert.equal(out.values.blockOffsets[1], 1);
  for (const key of ['history', 'voice', 'music', 'sfxBuffers', 'musicTrim', 'params', 'position', 'musicFile']) {
    assert.equal(key in out.values, false, key + ' should not be in values');
  }
});

test('migrateSaved handles a v1 record with no music and no effects', () => {
  const raw = v1Record();
  raw.musicTrim = null;
  raw.musicFile = null;
  raw.sfxClips = [];
  const out = migrateSaved(raw);
  assert.deepEqual(out.values.items, []);
  assert.deepEqual(out.files, {});
  assert.deepEqual(out.warnings, []);
  assert.equal(out.values.tracks[0].volume, 0.7);
});

test('migrateSaved warns about missing music but keeps the clip settings', () => {
  const raw = v1Record();
  raw.musicFile = null;
  const out = migrateSaved(raw);
  const music = out.values.items.find((clip) => clip.id === 'music');
  assert.ok(music);
  assert.equal(music.trimStartSec, 1.5);
  assert.equal(music.trimEndSec, 42.5);
  assert.ok(out.warnings.includes(WARN_MUSIC_NOT_SAVED));
  assert.ok(out.warnings.includes(WARN_EFFECTS_NOT_SAVED));
  assert.deepEqual(Object.keys(out.files), []);
});

test('migrateSaved round-trips a v2 record with its files', () => {
  const values = {
    scope: 'parts',
    items: [normalizeClip({ id: 'c1', name: 'one', fullSec: 10, trimEndSec: 10, track: 1 })],
    tracks: Array.from({ length: 6 }, (_, index) => ({ track: index + 1, volume: index === 0 ? 0.5 : 1, mute: false, loop: false, duck: index === 0 })),
    range: { inSec: 0, outSec: 10 },
    loopPlay: false,
    browserOpen: false,
    mixView: null,
    voiceGain: 1,
    videoDuck: false,
    hadVideo: false,
    hadEffects: false,
  };
  const file = fakeFile('one.wav', 20);
  const raw = { version: 2, ...values, files: { c1: file } };
  const out = migrateSaved(raw);
  assert.deepEqual(out.values, values);
  assert.equal(out.values.tracks[0].duck, true, 'a saved track Duck setting restores without toggling');
  assert.equal(out.files.c1, file);
  assert.deepEqual(out.warnings, []);
  assert.equal(raw.version, 2);
  assert.equal(raw.files.c1, file);
});

test('migrateSaved returns null for v3 null and junk without throwing', () => {
  assert.equal(migrateSaved({ version: 3, values: {} }), null);
  assert.equal(migrateSaved(null), null);
  assert.equal(migrateSaved(undefined), null);
  assert.equal(migrateSaved('junk'), null);
  assert.equal(migrateSaved([]), null);
  assert.equal(migrateSaved(42), null);
  assert.equal(migrateSaved({}), null);
  assert.equal(migrateSaved({ version: '2' }), null);
});

test('migrateSaved treats a v2 without a files map as empty files', () => {
  const out = migrateSaved({ version: 2, items: [], files: null });
  assert.deepEqual(out.values, { items: [] });
  assert.deepEqual(out.files, {});
  assert.deepEqual(out.warnings, []);
});