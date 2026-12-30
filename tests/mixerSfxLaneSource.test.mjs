import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Retargeted 2026-12-27: the old SFX and MUSIC lanes are gone. Every effect
// is a clip on one of the four new tracks (or a saved lane 5-6) in one
// .mixer-track-box; the music is a track-1 clip. These assertions now pin
// that box and its clip handling.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const body = (from, to) => {
  const at = panel.indexOf(from);
  assert.ok(at > -1, 'missing ' + from);
  return panel.slice(at, panel.indexOf(to, at));
};

test('lane markup: no Effects title or Add button, per-track hidden inputs, one empty hint', () => {
  assert.equal(panel.includes('<span className="mixer-track-name">Effects</span>'), false, 'the Effects title under the lane must be gone');
  assert.equal(panel.includes('>Add effects</button>'), false, 'the Add effects button must be gone');
  assert.equal(panel.includes('mixer-sfx-lane'), false, 'the old SFX lane element must be gone');
  const inputAt = panel.indexOf('trackFileRefs.current.set(track.track, el)');
  assert.ok(inputAt > -1, 'per-track file input exists');
  const inputLine = panel.slice(panel.lastIndexOf('<input', inputAt), panel.indexOf('\n', inputAt));
  assert.ok(inputLine.includes('type="file"'));
  assert.ok(inputLine.includes('multiple'));
  assert.ok(inputLine.includes("accept={MUSIC_EXTENSIONS.join(',')}"));
  assert.ok(panel.includes('mixer-track-empty'));
  assert.ok(panel.includes('Drop audio on any track'));
  assert.ok(panel.includes('onClick={laneClips.length === 0 ? () => openPickerForTrack(track.track) : undefined}'));
});

test('addFilesToTrack runs the guard, loader and checks, with one history push after the batch', () => {
  const add = body('const addFilesToTrack =', 'const applyEffectFiles =');
  const batch = readFileSync(new URL('../src/mixer/prepareBatch.js', import.meta.url), 'utf8');
  assert.ok(add.includes('prepareBatch('));
  assert.ok(add.includes('reject: (file) => musicFileRejection(file.name, file.size)'));
  assert.ok(add.includes('load: (file) => loadMusicFile('));
  assert.ok(batch.includes('for (const file of files'));
  assert.ok(batch.includes('await load(file)'));
  assert.ok(add.includes('addClip('));
  const loopAt = add.indexOf('prepareBatch(');
  const pushAt = add.indexOf('push(historyRef.current');
  assert.ok(loopAt > -1 && pushAt > loopAt, 'the single history push must come after the batch preparation');
  assert.equal((add.match(/push\(historyRef\.current/g) || []).length, 1);
  assert.ok(add.includes("logEvent('Mixer clip rejected: '"));
});

test('track onDrop stops propagation and resets the panel drop', () => {
  const drop = body('const onTrackDrop =', 'const onTrackDragEnter =');
  assert.ok(drop.includes('event.preventDefault()'));
  assert.ok(drop.includes('event.stopPropagation()'));
  assert.ok(drop.includes('addFilesToTrack('));
  assert.ok(panel.includes('onDrop={(event) => onTrackDrop(track.track, event)}'));
});

test('one setClips effect sits below the engine effect and builds the clips in full', () => {
  const setAt = panel.indexOf('engine.setClips(engineItems(), engineTracks())');
  assert.ok(setAt > -1, 'setClips call exists');
  assert.ok(setAt > panel.indexOf('}, [voiceInfo, musicInfo]);'), 'the clips effect must follow the engine effect');
  const effectStart = panel.lastIndexOf('useEffect(() => {', setAt);
  const effect = panel.slice(effectStart, panel.indexOf('}, [clips, voiceInfo, musicInfo, redraw, params, tracks]);', setAt));
  assert.ok(effect.includes('engineItems()'));
  assert.equal(effect.includes('sfxSlicedRef'), false, 'no sliced-effect ref: the engine slices the clip buffers');
  assert.equal(panel.includes('engine.setSfx('), false, 'the old setSfx is gone');
  assert.equal(panel.includes('sfxSlicedRef'), false, 'the sliced-effect ref is gone');
});

test('removing selected clips clears them in one history push', () => {
  const removeAll = body('const removeSfxByIds =', '// Clicking the empty effects lane');
  assert.ok(removeAll.includes('removeClips(clips, ids)'));
  assert.ok(removeAll.includes('setClips(result.list)'));
  assert.ok(removeAll.includes('push(historyRef.current, mixerPresent(result.list, tracks'));
  assert.ok(panel.includes('removeSfxByIds(clipSelectedIds)'));
});

test('history present is built by mixerPresent and resetMusicTrim commits the clip', () => {
  const present = body('const mixerPresent =', 'const liveClipIds =');
  assert.ok(present.includes('items,'));
  assert.ok(present.includes('tracks: trackList'));
  assert.ok(present.includes('range: rangeValue'));
  const commit = body('const commitClipRecord =', 'const sfxLanePxPerSec =');
  assert.ok(commit.includes('updateClip(clips, id, patch, durationSec)'));
  assert.ok(commit.includes('commitClips(result.list)'));
  const reset = body('const resetMusicTrim =', '// Rebuilds the engine');
  assert.ok(reset.includes('commitClips(result.list)'));
  assert.equal((panel.match(/createHistory\(/g) || []).length, 1, 'only the initial history is created; resets commit through commitClips');
  const undo = body('const onMixerUndo =', 'const onMixerRedo =');
  assert.ok(undo.includes('applyPresent(next.present)'));
});

test('Delete and Backspace appear only inside the Mixer key handler body', () => {
  const start = panel.indexOf('const onMixerKeyDown =');
  assert.ok(start > -1, 'Mixer key handler exists');
  const end = panel.indexOf("window.addEventListener('keydown', onMixerKeyDown)", start);
  for (const word of ["'Delete'", "'Backspace'"]) {
    let at = panel.indexOf(word);
    assert.ok(at > -1, word + ' is handled');
    while (at > -1) {
      assert.ok(at > start && at < end, word + ' must stay inside the key handler at ' + at);
      at = panel.indexOf(word, at + 1);
    }
  }
});

test('lane handlers make no speech request', () => {
  const add = body('const addFilesToTrack =', 'const applyEffectFiles =');
  const drop = body('const onTrackDrop =', 'const onTrackDragEnter =');
  for (const text of [add, drop]) {
    assert.equal(text.includes('requestSpeech'), false);
    assert.equal(text.includes('speak('), false);
    assert.equal(text.includes('counter'), false);
    assert.equal(text.includes('fetch('), false);
  }
});

test('CSS has clip/fade/trim rules and no new colour literal', () => {
  const block = css.split('\n').find((l) => l.includes('.mixer-sfx-block {'));
  assert.ok(block, 'expected the clip rule');
  assert.ok(block.includes('touch-action: none'));
  assert.equal(block.includes('height:'), false, 'the clip height comes from the measured row, not CSS');
  assert.ok(panel.includes("height: '100%'"), 'the JSX uses the full row height');
  assert.equal(css.includes('.mixer-sfx-lane {'), false, 'the old SFX lane CSS must be gone');
  assert.ok(css.includes('.mixer-track-box {'));
  assert.ok(css.includes('.mixer-track-row'));
});

test('lane order top to bottom is voice, the track box, then video', () => {
  const voiceAt = panel.indexOf('ref={voiceCanvasRef}');
  const boxAt = panel.indexOf('className="mixer-track-box"');
  const videoAt = panel.indexOf('mixer-video-track');
  assert.ok(voiceAt > -1 && boxAt > voiceAt && videoAt > boxAt, 'expected VOICE, then the track box, then VIDEO');
  assert.ok(panel.includes('--mixer-track-count\': visibleTracks.length'));
});

test('track headers hide their numbers and retain numbered controls', () => {
  const headAt = panel.indexOf('label={null}');
  assert.ok(headAt > -1, 'track headers hide their visible number');
  const head = panel.slice(headAt, panel.indexOf('</MixerHead>', headAt));
  for (const fragment of ['muted={track.mute}', 'volume={track.mute ? track.volume : track.volume || 1}', 'onToggleMute', 'onVolumeChange']) {
    assert.ok(head.includes(fragment), fragment + ' must be in the track header');
  }
  assert.ok(head.includes("title={'Duck track ' + track.track}"), 'Duck title retains the track number');
  assert.ok(head.includes("title={'Loop track ' + track.track}"), 'Loop title retains the track number');
  assert.equal(panel.includes('mixer-track-head-name">SFX'), false, 'the old SFX lane title is gone');
  assert.equal(head.includes('percent={pct}'), false, 'no percent bubble in the track header');
});

test('Duck and Loop live per lane in mixer-lane-buttons, not in a global toolbar', () => {
  assert.ok(panel.includes('mixer-lane-buttons'), 'per-lane button groups exist');
  assert.equal(panel.includes('mixer-clip-toolbar'), false, 'no global toolbar above all lanes');
  assert.equal(panel.includes('toolbarClip.loop'), false, 'no toolbarClip loop');
  assert.equal(panel.includes('toolbarClip.duck'), false, 'no toolbarClip duck');
  assert.ok(panel.includes('aria-label={"Duck track " + track.track}'), 'per-track Duck button exists');
  assert.ok(panel.includes('aria-label={"Loop track " + track.track}'), 'per-track Loop button exists');
  assert.ok(panel.includes('engineTracks()'), 'the track list drives the engine');
  assert.ok(panel.includes('gain: clip.gain'), 'each clip keeps its own gain');
  assert.ok(panel.includes('loop: clip.loop'), 'each clip keeps its loop');
  assert.ok(panel.includes('duck: clip.duck'), 'each clip keeps its duck');
  assert.ok(panel.includes('duckEnv: clip.duck || trackDuck ? combinedDuck : null'), 'the clip duck env follows its track as well as the clip');
  const combined = panel.slice(panel.indexOf('const getCombinedDuckEnv ='), panel.indexOf('const engineItems ='));
  assert.ok(combined.includes('clips.some((clip) => clip.duck) || tracks.some((track) => track.duck)'), 'voice duck is derived from saved clip/track state');
  assert.equal(combined.includes('params.duck'), false, 'voice duck does not depend on a second params flag');
  assert.equal(panel.includes('sfxDuckEnv: fxDuckEnv'), false, 'the export no longer takes a separate sfx duck envelope');
});

test('the video lane keeps Remove, Duck and Loop in its header section', () => {
  const mixerHeadAt = panel.indexOf('label="VIDEO"');
  assert.ok(mixerHeadAt > -1, 'VIDEO MixerHead exists');
  const headClose = panel.indexOf('/>', mixerHeadAt);
  assert.ok(headClose > mixerHeadAt, 'MixerHead self-closes');
  const buttonsSection = panel.slice(headClose);
  assert.ok(buttonsSection.includes('mixer-lane-buttons'), 'video lane buttons are in mixer-lane-buttons after the header');
  for (const label of ['Remove video', 'Duck video', 'Loop video', 'Replace video']) {
    assert.ok(buttonsSection.includes(label), label + ' must be in the video lane buttons section');
  }
  assert.equal(panel.includes('mixer-video-actions'), false, 'no mixer-video-actions in the caption');
});

test('muting a track dims its row like the voice and video rows', () => {
  assert.ok(panel.includes("(track.mute ? ' mixer-track-muted' : '')"));
  assert.ok(panel.includes("(params.voiceGain === 0 ? ' mixer-track-muted' : '')"));
  assert.ok(panel.includes("(videoMuted ? ' mixer-track-muted' : '')"));
});