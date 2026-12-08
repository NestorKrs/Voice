# Mixer sound effects lane plan (read-only investigation, batch 20261208-8 task 6)
No code changed. Raw grep:
```
mixPlan.js:83 buildMixPlan({voiceLength,musicLength,rate,params,duck})   mixCore.js:10 mixDown({voice,music,rate,options})
mixEngine.js:23 createMixEngine({createContext}) :73 load({voice,music,rate}) :105 setPlan(next)
mixExport.js:7 renderMix({voice,music,rate,params})   mixLoad.js:3-5 limits   mixHistory.js:5-43 present/past/future
```
a) Two-source shapes: buildMixPlan returns one music window (musicMode/fadeIn/fadeOut, mixPlan.js:83-123); engine load takes one voice+one music buffer and setPlan one plan (mixEngine.js:73,105); mixDown sums one music channel pair at one start (mixCore.js:10-60); renderMix wraps mixDown (mixExport.js:7). Each needs an `effects` list param threaded through, summed after music.
b) Model: lane state = array of clips `{name,buffer,offsetSec,trimStartSec,trimEndSec,gain,fadeInSec,fadeOutSec}`, hard limits MAX_SFX_CLIPS=8 and MAX_SFX_TOTAL_SECONDS=120 (decoded, sum), each clip also capped 60 s; offsets clamp like music offsetBounds.
c) ESTIMATE memory: decoded Float32 = seconds*rate*4*channels. At 44100 Hz: voice 600 s mono = 105840000 B (100.9 MiB); music 600 s stereo = 211680000 B (201.9 MiB); SFX cap 120 s stereo = 42336000 B (40.4 MiB). Scales linearly with rate (48000: x1.089).
d) loadMusicFile as-is (mixLoad.js:33-76): rejects non mp3/wav/m4a/ogg (30 MB cap), decodes, requires sampleRate === voice rate, caps 600 s, returns first 2 channels. Reusable per file with a smaller per-clip cap; must differ: per-clip/total SFX limits, name kept, rate re-decode on voice change like music.
e) History: mixHistory stores one present object (JSON-compared, 100 past, mixHistory.js:9-17); music present is five numbers in practice. SFX needs present.sfxClips as plain numbers only ({name,offsetSec,trimStartSec,trimEndSec,gain,fadeInSec,fadeOutSec} — buffer held outside history by name/index), else JSON compare/dupes break.
f) Reusable as-is: view-aware geometry (viewSec/pxPerSec/secToX/xToSec, mixView rulerTicks), fade strip + thin SVG ramps, trim/fade drag maths (mixDrag.js), snap (mixSnap.js), history (numeric present), peakWindow/clipLayout proportions.
g) Split (order matters, each ≤2 files, ~100 lines): 1 pure SFX clip model+limits (new mixSfx.js+tests) DONE (batch 20261208-9 task 3 — MAX_SFX_CLIPS 16, MAX_SFX_CLIP_SECONDS 60, packRows); 2 plan+mixDown effects sum (mixPlan.js/mixCore.js+tests); 3 engine load/setPlan effects (mixEngine.js+tests); 4 history present shape (MixerPanel+tests); 5 SFX lane UI reusing strip/geometry (MixerPanel/App.css+tests); 6 export renderMix effects (mixExport.js+tests).
h) Owner decisions: clip count/total seconds caps; duck under voice or not; loop per clip or not; gain range (0-1.5 like music?); file source (drop/pick/multiple at once, same extensions?); stereo kept or mono downmix; fade maximum (600 s like music?); saved in project or session only.

## Owner decisions (2026-12-08)
- Several clips in one lane (a list of effects, not a single effect slot).
- Files come from the owner's own files first. A Freesound search (API token, as in the Blender add-on the owner linked) is planned for later and is UNVERIFIED here: browser access, licences and attribution are not checked, and there is no code for it.
- Effects get trim, fades and loop like the music clip.
- Ducking of effects is decided (batch 20261208-12): each clip carries a duck flag, default off, and effects are not ducked (the flag has no behaviour).
- Upload limits are decided later; first-pass constants MAX_SFX_CLIPS 16 and MAX_SFX_CLIP_SECONDS 60 live in src/mixSfx.js for the owner to tune.
- Effects stack in rows when they overlap (packRows in src/mixSfx.js).

## Lane decisions (batch 20261208-14, built)
- Limits: 16 clips, 60 s per clip, 120 s total live trimmed, 240 s retained decoded buffers for undo, 10 MB per file (src/mixSfxLane.js; MAX_SFX_CLIPS/MAX_SFX_CLIP_SECONDS in src/mixSfx.js).
- A new clip starts at the playhead (placeOffset(position, durationSec)).
- Effect records live in the Mixer history present (mixerPresent + sfxToPresent) with buffers held by id outside history; loading or removing music resets the history as before, and a pruned clip is not restored by undo (sfxFromPresent drops it).
- Clips are decoded at the voice rate and decoded again from the kept File when the voice rate changes; a failed re-decode removes the clip with its exact reason.
- Effects are not muted by the voice or music mute buttons (the per-clip duck flag has no behaviour; the lane Duck ducks the whole effects bus).
- Download mix includes committed effects (full decoded buffers through renderMix) but still needs music loaded.
- Feedback (2026-12-08): no Add button and no Effects title under the lane; click the empty lane (or drop files on it) to add clips, exactly like the music lane (picker only when the lane is empty); the Remove X in the effects controls row removes all effects at once.
- Second feedback (2026-12-08): lane order chunks, SFX, music; the SFX row is title/mute/volume/X like the other lanes (master gain multiplies every clip, mute restores the last slider value); Undo/Redo/Zoom sit under all lanes; clicking the lane background opens the multi-select picker at any time; SFX Duck uses the music duck envelope (bus curve live, envelope multiply in the export) and SFX Loop loops every clip.
- Third feedback (2026-12-08): no per-clip volume slider and no duplicate per-clip Loop icon (adding or selecting a clip shows no extra controls; the lane master slider, Duck and Loop-all are the only SFX level/loop controls); titles/mute/sliders align in fixed columns, muting SFX dims its lane, music Duck/Loop sit next to the music X, and MUSIC/SFX titles show only under their lanes in teal.
- Fourth feedback (2026-12-08): the music file name sits after the music icons (static MUSIC label at the row start); triggered Duck/Loop icons use the same play-active teal highlight as the mute buttons.

## Next tasks in order (after the DONE pure model and renderer above)
1. DONE (batch 20261208-11 task 5): pure effects bus renderer src/mixSfxRender.js (renderSfxBus: per-clip trim via sliceTrim, offset, loop, fades/gain via normalizeSfxClip, added contributions, no limiter); tests/mixSfxRender.test.mjs. Not imported by the app yet.
2. DONE (batch 20261208-12): pure schedule plan src/mixSfxPlan.js (sfxGainAt, sfxGainPoints, sfxSchedule; envelope proven against renderSfxBus), history helpers src/mixSfxState.js (plain-number records, buffers by id outside history), engine setSfx in src/mixEngine.js (lazy bus into master, per-clip source plus gain), and the effects bus in mixDown and renderMix; tests/mixSfxPlan.test.mjs, tests/mixSfxState.test.mjs, tests/mixEngineSfx.test.mjs, tests/mixSfxExport.test.mjs. Diagnosis: docs/mixer-sfx-engine-diagnosis.md. Nothing in the app passes effect clips yet, so nothing is audible and Download mix excludes effects.
3. DONE (batch 20261208-14): the lane UI in MixerPanel/App.css (src/mixSfxLane.js helpers+loader; third Effects track with drop/Add at the voice rate, stacked rows by packRows, selection and Delete/Backspace/X, per-clip move/trim/fades/gain/Loop on separate preview state, effects records in the Mixer history present via mixerPresent, live playback through engine setSfx, effects in Download mix); tests/mixSfxLane.test.mjs, tests/mixerSfxLaneSource.test.mjs, tests/mixerSfxEditSource.test.mjs, tests/mixerSfxExportSource.test.mjs. Diagnosis: docs/mixer-sfx-lane-diagnosis.md. Drop, drag, layout, drawing, sound and saved files are unproven here (owner live list in docs/handoff.md).
- Recorded (batch 20261208-12, updated batch 20261208-14): effects are not ducked (the duck flag has no behaviour), effects are not affected by the voice or music mute, clips are decoded at the voice rate and decoded again when it changes (a failure removes the clip with its exact reason), and Download mix now includes committed effects but still needs music loaded ("Load a music file first.").

## Owner interpretation (2026-12-08, batch 20261208-11)
- The third lane is the sound effects lane.
- The export is one finished mix of the Mixer timeline (voice length, Settings WAV/MP3, save dialog first — built in batch 20261208-11 task 4).
- A multi-clip export or stems may come later; none exists now.

## Open decisions (batch 20261208-14)
- Effects-only export (Download mix with effects but no music) or keep the music requirement.
- Freesound search (planned earlier; browser access, licences and attribution unverified, no code).
- Saving effect clips with the project (buffers/Files are session-only today).
- Snapping for effects (move/trim snap to 0 and the mix end, like music).
- Per-clip duck flag behaviour (today the flag is stored but has no effect).
- Effects in the shortcuts panel (Delete/Backspace for the selected effect are not listed there).
