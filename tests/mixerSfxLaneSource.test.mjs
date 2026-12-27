import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: if the lane onDrop lost stopPropagation, the drop test
// below fails (the panel music drop would load effects as music). If the
// history present ignored effects, the mixerPresent tests below fail (the
// push in commitMusicClip / resetMusicTrim would carry no sfx records, so
// undo could not restore the lane).

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const body = (from, to) => {
  const at = panel.indexOf(from);
  assert.ok(at > -1, 'missing ' + from);
  return panel.slice(at, panel.indexOf(to, at));
};

test('lane markup: no Effects title or Add button, hidden multiple input, click-or-drop hint', () => {
  assert.equal(panel.includes('<span className="mixer-track-name">Effects</span>'), false, 'the Effects title under the lane must be gone');
  assert.equal(panel.includes('>Add effects</button>'), false, 'the Add effects button must be gone');
  const inputAt = panel.indexOf('ref={sfxFileRef}');
  assert.ok(inputAt > -1, 'hidden effects input exists');
  const inputLine = panel.slice(panel.lastIndexOf('<input', inputAt), panel.indexOf('\n', inputAt));
  assert.ok(inputLine.includes('type="file"'));
  assert.ok(inputLine.includes('multiple'));
  assert.ok(inputLine.includes("accept={MUSIC_EXTENSIONS.join(',')}"));
  const hint = body('const sfxHint =', 'const viewNow');
  assert.ok(hint.includes("'Click or drop sound effects here ('"));
  assert.ok(hint.includes("MUSIC_EXTENSIONS.join(' ')"));
  assert.ok(hint.includes('MAX_SFX_CLIP_SECONDS'));
  assert.ok(hint.includes('MAX_SFX_CLIPS'));
  assert.ok(panel.includes('mixer-sfx-lane'));
  assert.ok(panel.includes('ref={sfxLaneRef}'));
  assert.ok(panel.includes('mixer-lane mixer-sfx-lane mixer-lane-choose'));
  // Retargeted 2026-12-09: the old inline lane onClick cleared the single
  // selectedId; the lane now calls openSfxPicker and the click after a
  // moved box drag is suppressed by a one-shot document listener, not a
  // lanes-wrap capture.
  assert.ok(panel.includes('onClick={openSfxPicker}'), 'empty SFX lane click opens the picker');
  assert.ok(!panel.includes('onClickCapture={onBoxClickCapture}'), 'the lanes wrap no longer captures the box click');
  assert.ok(panel.includes("document.addEventListener('click', onClick, true)"), 'the box suppresses the next click on document');
});

test('applyEffectFiles runs the guard, loader and checks, with one history push after the loop', () => {
  // Retargeted 2026-12-09: removeSfxById was removed and replaced by
  // removeSfxByIds, so applyEffectFiles now ends at removeSfxByIds.
  const apply = body('const applyEffectFiles =', 'const removeSfxByIds =');
  assert.ok(apply.includes('sfxFileRejection(file)'));
  assert.ok(apply.includes('await loadSfxFile('));
  assert.ok(apply.includes('checkEffectAdd({ records: current'));
  assert.ok(apply.includes('placeEffects({ records: sfxClips'));
  const loopAt = apply.indexOf('for (const file of fileList)');
  const pushAt = apply.indexOf('push(historyRef.current');
  assert.ok(loopAt > -1 && pushAt > loopAt, 'the single history push must come after the file loop');
  assert.equal((apply.match(/push\(historyRef\.current/g) || []).length, 1);
  assert.ok(apply.includes("logEvent('Mixer effect rejected: '"));
});

test('lane onDrop stops propagation and resets the panel drop; music tint reads sfxDropActive', () => {
  const drop = body('const onSfxDrop =', '// Remove the selected effect with the keyboard');
  assert.ok(drop.includes('event.preventDefault()'));
  assert.ok(drop.includes('event.stopPropagation()'));
  assert.ok(drop.includes('resetPanelDrop()'));
  assert.ok(drop.includes('applyEffectFiles(event.dataTransfer.files)'));
  assert.ok(panel.includes('dropActive && !sfxDropActive'));
});

test('one setClips effect sits below the engine effect and builds the clips in full', () => {
  const setAt = panel.indexOf('engine.setClips(buildClipItems(), buildClipTracks())');
  assert.ok(setAt > -1, 'setClips call exists');
  assert.ok(setAt > panel.indexOf('}, [voiceInfo, musicInfo]);'), 'the clips effect must follow the engine effect');
  const effectStart = panel.lastIndexOf('useEffect(() => {', setAt);
  const effect = panel.slice(effectStart, panel.indexOf('}, [sfxClips, voiceInfo, musicInfo, redraw, params, sfxMasterGain, sfxDuck]);', setAt));
  assert.ok(effect.includes('buildClipItems()'));
  assert.equal(effect.includes('sfxSlicedRef'), false, 'no sliced-effect ref: the engine slices the clip buffers');
  assert.equal(effect.includes('sliceTrim('), false, 'no sliceTrim: the engine slices the clip buffers');
  assert.equal(panel.includes('engine.setSfx('), false, 'the old setSfx is gone');
  assert.equal(panel.includes('sfxSlicedRef'), false, 'the sliced-effect ref is gone');
});

test('clicking the empty lane opens the picker, with the exact voice reasons and no picker without a voice', () => {
  const picker = body('const openSfxPicker =', 'const removeAllSfx =');
  assert.ok(picker.includes('if (!voiceInfo)'));
  assert.ok(picker.includes("busy ? 'Loading voice...' : 'Load a voice first.'"));
  assert.equal(picker.includes('setSfxWarning(wait)'), false, 'no lane warning element');
  assert.ok(picker.includes("logEvent('Mixer effect rejected: ' + wait)"));
  assert.ok(picker.includes('sfxFileRef.current?.click()'));
});

test('the Remove X removes all effects in one history push, like music Remove', () => {
  const removeAll = body('const removeAllSfx =', '// Per-clip editing');
  assert.ok(removeAll.includes('setSfxClips([])'));
  // Retargeted 2026-12-09: the old removeAllSfx cleared the single selectedId;
  // the new list state clears with setSfxSelectedIds([]).
  assert.ok(removeAll.includes('setSfxSelectedIds([])'));
  assert.ok(removeAll.includes('push(historyRef.current, mixerPresent(undefined, []))'));
  assert.ok(panel.includes("title={sfxClips.length > 0 ? 'Remove effects' : 'No effects loaded.'}"));
  assert.ok(panel.includes('disabled={sfxClips.length === 0}'));
  assert.equal(panel.includes('title="Remove the selected effect"'), false, 'the selected-clip X must be gone');
});

test('history present is built by mixerPresent and resetMusicTrim uses it', () => {
  const present = body('const mixerPresent =', 'const restoreSfxClips =');
  assert.ok(present.includes('sfxToPresent(records)'));
  const commit = body('const commitMusicClip =', 'const applyMusicClip =');
  assert.ok(commit.includes('push(historyRef.current, mixerPresent(next))'));
  const reset = body('const resetMusicTrim =', '// Rebuilds the engine');
  assert.ok(reset.includes('createHistory(full ? mixerPresent() : null)'));
  assert.equal((panel.match(/createHistory\(/g) || []).length, 2, 'only the initial history and the reset create histories');
  const undo = body('const onMixerUndo =', 'const onMixerRedo =');
  assert.ok(undo.includes('restoreSfxClips('));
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
  const apply = body('const applyEffectFiles =', 'const removeSfxById =');
  const drop = body('const onSfxDrop =', '// Remove the selected effect with the keyboard');
  for (const text of [apply, drop]) {
    assert.equal(text.includes('requestSpeech'), false);
    assert.equal(text.includes('speak('), false);
    assert.equal(text.includes('counter'), false);
    assert.equal(text.includes('fetch('), false);
  }
});

test('CSS has mixer-sfx rules and no new colour literal', () => {
  const sfxLines = css.split('\n').filter((line) => line.includes('mixer-sfx-'));
  assert.ok(sfxLines.length >= 8, 'expected the lane, block, canvas, name and warning rules');
  for (const line of sfxLines) {
    assert.equal(line.includes('#'), false, 'no colour literal in added line: ' + line);
  }
  assert.ok(css.includes('.mixer-sfx-lane {'));
  assert.ok(css.includes('.mixer-sfx-block {'));
  assert.ok(css.includes('.mixer-sfx-block-danger {'));
  const block = css.split('\n').find((l) => l.includes('.mixer-sfx-block {'));
  assert.ok(block.includes('touch-action: none'));
  assert.equal(block.includes('height:'), false, 'the SFX block height comes from the measured row, not CSS');
  assert.ok(panel.includes('sfxRow.blockHeight'), 'the JSX uses the measured block height');
});

test('lane order top to bottom is chunks (voice), SFX, music', () => {
  const voiceAt = panel.indexOf('ref={voiceCanvasRef}');
  const sfxAt = panel.indexOf('ref={sfxLaneRef}');
  const musicAt = panel.indexOf('ref={musicLaneRef}');
  assert.ok(voiceAt > -1 && sfxAt > voiceAt && musicAt > sfxAt, 'expected VOICE, then SFX, then MUSIC lanes');
});

test('the SFX header reads SFX, mute, volume slider, Remove X like the other lanes', () => {
  const titleAt = panel.indexOf('mixer-track-head-name">SFX</span>');
  const muteAt = panel.indexOf("'Unmute SFX' : 'Mute SFX'", titleAt);
  const volumeAt = panel.indexOf('aria-label="SFX volume"', titleAt);
  const removeAt = panel.indexOf("'Remove effects'", volumeAt);
  assert.ok(titleAt > -1 && muteAt > titleAt && volumeAt > muteAt && removeAt > volumeAt, 'expected SFX title, mute, slider, X in order');
  assert.ok(panel.includes("aria-label={sfxMasterGain === 0 ? 'Unmute SFX' : 'Mute SFX'}"));
  assert.ok(panel.includes('max="1.5"'));
});

test('Undo, Redo and Zoom are on the controlRef handle, not in the row under all lanes', () => {
  const rowAt = panel.indexOf('className="mixer-mix-row"');
  const row = panel.slice(rowAt, panel.indexOf('className="mixer-message"', rowAt));
  for (const label of ['aria-label="Undo"', 'aria-label="Redo"', 'aria-label="Zoom out"', 'aria-label="Zoom in"']) {
    assert.equal(row.includes(label), false, label + ' must be gone from the under-lanes row');
  }
  assert.ok(panel.includes('undo: onMixerUndo') && panel.includes('redo: onMixerRedo'));
  assert.ok(panel.includes('zoomIn:') && panel.includes('zoomOut:'));
});

test('lane Duck is wired through the track gain and the per-clip duck envelope; the SFX loop button is gone', () => {
  assert.ok(panel.includes('title="Duck"'));
  assert.equal(panel.includes('title="Loop the effects until the end of the voice"'), false, 'the SFX loop button must be gone');
  assert.ok(panel.includes('volume: sfxMasterGain'), 'the SFX track volume carries the lane gain');
  assert.ok(panel.includes('gain: record.gain'), 'each effect clip keeps its own gain');
  assert.ok(panel.includes('loop: record.loop'));
  assert.equal(panel.includes('loop: record.loop || sfxLoopAll'), false, 'the lane loop OR must be gone');
  assert.ok(panel.includes('duckEnv: duck ? fxDuck : null'), 'each effect clip carries the lane duck envelope');
  assert.equal(panel.includes('sfxDuckEnv: fxDuckEnv'), false, 'the export no longer takes a separate sfx duck envelope');
  assert.ok(panel.includes("(sfxDuck ? ' play-active' : '')"));
  assert.equal(panel.includes("(sfxLoopAll ? ' play-active' : '')"), false, 'the lane loop play-active class must be gone');
  assert.ok(panel.includes("(params.duck ? ' play-active' : '')"));
  assert.ok(panel.includes("(params.loop ? ' play-active' : '')"));
  assert.equal((panel.match(/\? ' active' : ''/g) || []).length, 0, 'the folder panel active class is gone');
  assert.ok(panel.includes("(libraryOpen ? ' is-open' : '')"), 'the audio library wrapper gets is-open');
  assert.ok(panel.includes("(loopPlay ? ' play-active' : '')"), 'play-active class is the preview Loop button');
});

test('music Duck and Loop sit next to the music Remove X in the MUSIC header', () => {
  const headerAt = panel.indexOf('mixer-track-row', panel.indexOf('MUSIC'));
  const removeAt = panel.indexOf('aria-label="Remove music"', headerAt);
  const duckAt = panel.indexOf('aria-label="Duck the music under the voice"', removeAt);
  const loopAt = panel.indexOf('aria-label="Loop the music until the end of the voice"', duckAt);
  assert.ok(removeAt > -1 && duckAt > removeAt && loopAt > duckAt, 'expected music Remove, then Duck, then Loop in the header');
  const rowAt = panel.indexOf('className="mixer-mix-row"');
  const rowEnd = panel.indexOf('className="mixer-body"', rowAt);
  const row = panel.slice(rowAt, rowEnd);
  assert.equal(row.includes('aria-label="Duck the music under the voice"'), false);
  assert.equal(row.includes('aria-label="Loop the music until the end of the voice"'), false);
});

test('muting SFX dims its lane like the voice and music lanes', () => {
  assert.ok(panel.includes("(sfxMasterGain === 0 ? ' mixer-track-muted' : '')"));
});
