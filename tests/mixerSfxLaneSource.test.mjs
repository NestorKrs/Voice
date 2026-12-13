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
  const loopAt = apply.indexOf('for (const file of list)');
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

test('engine setSfx effect sits below the engine effect and reuses sliced channels', () => {
  const setAt = panel.indexOf('engine.setSfx(list)');
  assert.ok(setAt > -1, 'setSfx call exists');
  assert.ok(setAt > panel.indexOf('}, [voiceInfo, musicInfo, redraw]);'), 'setSfx effect must follow the engine effect');
  const effectStart = panel.lastIndexOf('useEffect(() => {', setAt);
  const effect = panel.slice(effectStart, panel.indexOf('}, [sfxClips, voiceInfo, musicInfo, redraw, sfxMasterGain, sfxDuck]);', setAt));
  assert.ok(effect.includes('sfxSlicedRef'));
  assert.ok(effect.includes('sliceTrim('));
  assert.ok(effect.includes('entry.rate !== voiceInfo.rate'));
});

test('clicking the empty lane opens the picker, with the exact voice reasons and no picker without a voice', () => {
  const picker = body('const openSfxPicker =', 'const removeAllSfx =');
  assert.ok(picker.includes('if (!voiceInfo)'));
  assert.ok(picker.includes("busy ? 'Loading voice...' : 'Load a voice first.'"));
  assert.ok(picker.includes('setSfxWarning(wait)'));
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
  assert.ok(block.includes('height: 66px'));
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

test('Undo, Redo and Zoom sit in the row under all lanes, exactly once each', () => {
  const rowAt = panel.indexOf('className="mixer-mix-row"');
  const row = panel.slice(rowAt, panel.indexOf('className="mixer-message"', rowAt));
  for (const label of ['aria-label="Undo"', 'aria-label="Redo"', 'aria-label="Zoom out"', 'aria-label="Zoom in"']) {
    assert.ok(row.includes(label), label + ' must be in the under-lanes row');
    assert.equal((panel.match(new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length, 1, label + ' rendered once');
  }
});

test('lane Duck is wired through master gain and the duck envelope; the SFX loop button is gone', () => {
  assert.ok(panel.includes('title="Duck the effects under the voice"'));
  assert.equal(panel.includes('title="Loop the effects until the end of the voice"'), false, 'the SFX loop button must be gone');
  assert.ok(panel.includes('gain: record.gain * sfxMasterGain'));
  assert.ok(panel.includes('loop: record.loop'));
  assert.equal(panel.includes('loop: record.loop || sfxLoopAll'), false, 'the lane loop OR must be gone');
  assert.ok(panel.includes('duckEnv: fxDuckEnv'));
  assert.ok(panel.includes('sfxDuckEnv: fxDuckEnv'));
  assert.ok(panel.includes("(sfxDuck ? ' play-active' : '')"));
  assert.equal(panel.includes("(sfxLoopAll ? ' play-active' : '')"), false, 'the lane loop play-active class must be gone');
  assert.ok(panel.includes("(params.duck ? ' play-active' : '')"));
  assert.ok(panel.includes("(params.loop ? ' play-active' : '')"));
  // Retargeted 2026-12-09: the preview Loop button now uses play-active
  // (teal fill like mute and play) at the owner's request; the folder-panel
  // button alone keeps the clip editor's border-only ' active' class.
  // Retargeted 2026-12-13: the video dock adds three size buttons that use
  // the same ' active' class as the folder panel; outside the dock the
  // folder-panel button is still the only one.
  const withoutDockSizes = panel.replace(/className=\{'mixer-video-dock-size' \+ \(videoDockSize === '[sml]' \? ' active' : ''\)/g, '');
  assert.equal((withoutDockSizes.match(/\? ' active' : ''/g) || []).length, 1, 'only the folder panel button uses the active class outside the dock');
  assert.equal((panel.match(/\? ' active' : ''/g) || []).length, 4, 'the dock adds its three size buttons');
  assert.ok(panel.includes("(loopPlay ? ' play-active' : '')"), 'play-active class is the preview Loop button');
  assert.ok(panel.includes("(browserOpen ? ' active' : '')"), 'active class is the folder panel button');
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
