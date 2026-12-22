import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the SFX, Music and Video headers each end in one mixer-lane-buttons row', () => {
  assert.equal((panel.match(/className="mixer-lane-buttons"/g) || []).length, 3, 'one row per buttoned header');
  assert.equal(panel.includes('mixer-head-actions'), false, 'the old loose-row class is gone from the markup');
});

test('the single CSS rule pins the row to the bottom of its header cell', () => {
  const at = css.indexOf('.mixer-lane-buttons {');
  assert.ok(at >= 0, 'the shared rule exists');
  const end = css.indexOf('}', at);
  const rule = css.slice(at, end);
  for (const decl of ['display: flex', 'flex-wrap: wrap', 'gap: 8px', 'margin-top: auto', 'align-items: center']) {
    assert.ok(rule.includes(decl), 'missing ' + decl);
  }
  assert.equal(css.includes('.mixer-head-actions'), false, 'the old loose-row rule is gone');
});

test('Voice has no button row while the other three do, with their own buttons', () => {
  const voiceAt = panel.indexOf('label="VOICE"');
  const laneOpen = panel.lastIndexOf('<LaneHeader', voiceAt);
  const sfxAt = panel.indexOf('mixer-track-head-name">SFX');
  const musicAt = panel.indexOf('mixer-track-head-name">MUSIC');
  const videoAt = panel.indexOf('mixer-track-head-name">VIDEO');
  assert.ok(voiceAt > -1 && laneOpen > -1 && laneOpen < voiceAt && sfxAt > voiceAt && musicAt > sfxAt && videoAt > musicAt, 'the four header cells are in order');
  const voice = panel.slice(voiceAt, sfxAt);
  assert.equal(voice.includes('mixer-lane-buttons'), false, 'Voice renders no empty row');
  const sfx = panel.slice(sfxAt, musicAt);
  assert.equal((sfx.match(/className="mixer-lane-buttons"/g) || []).length, 1, 'SFX one row');
  assert.ok(sfx.includes('Remove effects') && sfx.includes('Duck the effects under the voice'), 'SFX buttons');
  const music = panel.slice(musicAt, videoAt);
  assert.equal((music.match(/className="mixer-lane-buttons"/g) || []).length, 1, 'Music one row');
  assert.ok(music.includes('Remove music') && music.includes('Duck the music under the voice') && music.includes('Loop the music until the end of the voice'), 'Music buttons');
  const video = panel.slice(videoAt);
  assert.equal((video.match(/className="mixer-lane-buttons"/g) || []).length, 1, 'Video one row');
  assert.ok(video.includes('Remove video') && video.includes('Duck the video audio under the voice') && video.includes('Loop the video until the end of the mix') && video.includes('Replace video'), 'Video buttons');
});