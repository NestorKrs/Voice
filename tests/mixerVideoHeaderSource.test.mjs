import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const video = readFileSync(join(root, 'src/MixerVideo.jsx'), 'utf8');

// retargeted 20261227-6: the VIDEO header is the one-line MixerHead (label,
// mute, volume) and Remove/Duck/Loop/Replace live in mixer-lane-buttons right
// after the header, inside the VIDEO track row.
const videoHeader = () => {
  const at = panel.indexOf('label="VIDEO"');
  assert.ok(at > -1, 'the VIDEO header exists');
  const headClose = panel.indexOf('/>', at);
  assert.ok(headClose > at, 'MixerHead self-closes');
  const buttonsAt = panel.indexOf('mixer-lane-buttons', headClose);
  assert.ok(buttonsAt > -1, 'video lane buttons exist after the header');
  const buttonsEnd = panel.indexOf('</div>', buttonsAt);
  return panel.slice(at, buttonsEnd > -1 ? buttonsEnd : panel.length);
};

test('the video lane buttons have Remove, Duck, Loop, Replace in that order, after the header', () => {
  const header = videoHeader();
  const muteAt = header.indexOf('muteLabel="Mute video audio"');
  assert.ok(muteAt > -1, 'the video mute button stays first');
  const labels = [
    'Remove video',
    'Duck video',
    'Loop video',
    'Replace video',
  ];
  const positions = labels.map((label) => header.indexOf(label, muteAt));
  for (let i = 0; i < labels.length; i += 1) assert.ok(positions[i] > muteAt, 'the buttons must have ' + labels[i]);
  for (let i = 1; i < positions.length; i += 1) assert.ok(positions[i] > positions[i - 1], 'the four buttons must be in order Remove, Duck, Loop, Replace');
  const remove = header.indexOf('aria-label="Remove video"');
  assert.ok(header.slice(remove, remove + 220).includes('onClick={handleRemoveVideo}'), 'Remove must call the remove handler');
  const replace = header.indexOf('aria-label="Replace video"');
  assert.ok(header.slice(replace, replace + 260).includes('onClick={openVideoDockPicker}'), 'Replace must call the picker handler');
});

test('the preview box keeps only the fullscreen button; Export SRT is in the Mixer header; the dock has no round icons', () => {
  const dockAt = panel.indexOf("className={'mixer-video-dock'");
  assert.ok(dockAt > -1, 'the dock exists');
  const dockEnd = panel.indexOf('mixer-message', dockAt);
  const dock = panel.slice(dockAt, dockEnd);
  assert.equal((dock.match(/className="icon-btn"/g) || []).length, 0, 'the dock must hold no round icon button');
  assert.equal((dock.match(/className="icon-btn mixer-remove"/g) || []).length, 0, 'the dock must hold no Remove video X');
  assert.equal(dock.includes('Export SRT'), false, 'Export SRT moved to the Mixer header');
  const portalAt = panel.indexOf('mixer-head-group');
  assert.ok(panel.slice(portalAt, panel.indexOf(', headSlot)', portalAt)).includes('>SRT</button>'), 'SRT sits in the header portal after Download');
  assert.ok(panel.slice(portalAt, panel.indexOf(', headSlot)', portalAt)).includes('aria-label="Export SRT"'), 'SRT keeps Export SRT as its aria-label');
  assert.ok(dock.includes('mixer-video-fullscreen-btn'), 'the fullscreen button is the only round icon in the box');
  const stageAt = panel.indexOf("className={'mixer-video-stage'");
  const stageEnd = panel.indexOf('mixer-video-dock-size-row', stageAt);
  const stage = panel.slice(stageAt, stageEnd);
  assert.ok(stage.includes('mixer-video-fullscreen-btn'), 'the fullscreen button sits inside the video box');
  const stageIcons = stage.match(/className="icon-btn[^"]*"/g) || [];
  assert.equal(stageIcons.length, 1, 'the box has exactly one round icon');
  assert.equal((stage.match(/mixer-video-fullscreen-btn/g) || []).length, 1, 'that icon is the fullscreen button');
  assert.equal((stage.match(/icon-btn mixer-remove/g) || []).length, 0, 'the box has no Remove video X');
});

test('Loop has aria-pressed, and the modulo and lane repeat code exist', () => {
  assert.ok(panel.includes('aria-pressed={videoLoop}'), 'the video Loop must be toggleable');
  assert.ok(panel.includes('setVideoLoop(!videoLoop)'), 'the Loop click must toggle the state');
  assert.ok(panel.includes('loop={videoLoop}'), 'the panel must pass loop to the video and lane');
  assert.ok(video.includes('const looped = Boolean(loop) && durationSec > 0'), 'the playback must use the modulo');
  assert.ok(video.includes('((at - offsetSec) % durationSec + durationSec) % durationSec'), 'the playback must modulo the video time');
  assert.ok(video.includes('if (loop && mixSec > durationSec)'), 'the lane must repeat to the mix end when looping');
  assert.ok(video.includes('drawWindow(offsetSec + k * durationSec)'), 'the lane must draw each repeat');
});

test('Duck is enabled with a video and disabled without an audio track, with no speech or counter calls', () => {
  const header = videoHeader();
  assert.ok(header.includes('aria-label="Duck video"'), 'Duck must keep its aria-label');
  assert.ok(header.includes('aria-pressed={params.videoDuck}'), 'Duck must be toggleable');
  assert.ok(header.includes('disabled={!videoAudioInfo || videoAudioRemoved}'), 'Duck must be disabled only without a video audio track');
  assert.ok(header.includes("title={!videoAudioInfo || videoAudioRemoved ? 'No video audio' : (params.videoDuck ? 'Stop duck' : 'Duck video')}"), 'Duck must carry the short titles');
  assert.equal(header.includes('Video duck is not available yet.'), false, 'the old unavailable title must be gone');
  assert.equal(header.includes('requestSpeech'), false, 'the header must not call requestSpeech');
  assert.equal(header.includes('counter'), false, 'the header must not touch the request counter');
  assert.equal(header.includes('fetch('), false, 'the header must not fetch');
});
