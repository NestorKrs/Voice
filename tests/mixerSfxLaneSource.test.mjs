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

test('lane markup: Effects label, Add button, hidden multiple input, constant-built hint', () => {
  assert.ok(panel.includes('<span className="mixer-track-name">Effects</span>'));
  assert.ok(panel.includes('>Add effects</button>'));
  const inputAt = panel.indexOf('ref={sfxFileRef}');
  assert.ok(inputAt > -1, 'hidden effects input exists');
  const inputLine = panel.slice(panel.lastIndexOf('<input', inputAt), panel.indexOf('\n', inputAt));
  assert.ok(inputLine.includes('type="file"'));
  assert.ok(inputLine.includes('multiple'));
  assert.ok(inputLine.includes("accept={MUSIC_EXTENSIONS.join(',')}"));
  const hint = body('const sfxHint =', 'const sfxAddDisabledReason');
  assert.ok(hint.includes("'Drop sound effects here ('"));
  assert.ok(hint.includes("MUSIC_EXTENSIONS.join(' ')"));
  assert.ok(hint.includes('MAX_SFX_CLIP_SECONDS'));
  assert.ok(hint.includes('MAX_SFX_CLIPS'));
  assert.ok(panel.includes('className="mixer-sfx-lane"') || panel.includes('mixer-sfx-lane'));
  assert.ok(panel.includes('ref={sfxLaneRef}'));
});

test('applyEffectFiles runs the guard, loader and checks, with one history push after the loop', () => {
  const apply = body('const applyEffectFiles =', 'const removeSfxById =');
  assert.ok(apply.includes('sfxFileRejection(file)'));
  assert.ok(apply.includes('await loadSfxFile('));
  assert.ok(apply.includes('checkEffectAdd({ records: current'));
  assert.ok(apply.includes('newSfxRecord({ id'));
  assert.ok(apply.includes('placeOffset(position, durationSec)'));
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
  const effect = panel.slice(effectStart, panel.indexOf('}, [sfxClips, voiceInfo, musicInfo, redraw]);', setAt));
  assert.ok(effect.includes('sfxSlicedRef'));
  assert.ok(effect.includes('sliceTrim('));
  assert.ok(effect.includes('entry.rate !== voiceInfo.rate'));
});

test('the three Add disabled titles exist', () => {
  const reason = body('const sfxAddDisabledReason =', 'const viewNow');
  assert.ok(reason.includes("'Loading voice...'"));
  assert.ok(reason.includes("'Load a voice first.'"));
  assert.ok(reason.includes("'Effects limit reached ('"));
  assert.ok(panel.includes("|| 'Add sound effects'"));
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
  assert.ok(css.includes('.mixer-sfx-scroll {'));
  assert.ok(css.includes('overflow-y: auto'));
  const block = css.split('\n').find((l) => l.includes('.mixer-sfx-block {'));
  assert.ok(block.includes('touch-action: none'));
});
