# Mixer six-track lane plan (20261223-2, plan only)

Read-only plan; no code changes in this batch. Counts are `wc -l`; stage line changes are estimates to confirm per stage.

## 1. Data model: one kind of item

One item: {id, name, track 0-5, offsetSec, trimStartSec, trimEndSec, gain 0-2, fadeInSec, fadeOutSec, loop, duck}. One buffer Map by id (name, file, channels, rate, seconds, peaks). One list; six equal tracks; voice stays the timeline base and video audio stays its own bus, both outside the six. After migration there is no musicInfo/musicTrim/params music field: the music file is an item like any other. Legacy names are read only by the migration (§2) and disappear in stage 6.

## 2. Migration: every saved mix and session loads without losing or moving audio

Old saved record (mixSaveModel.js SAVE_VERSION 1): values.params + values.musicTrim + values.musicFile (File) + values.sfx (presents) + hadVideo/hadEffects + pushedClips.
- On open, before UI: decode values.musicFile at the voice rate (mixLoad.js loadMusicFile, today's exact error path), then build one item: track 0, offsetSec = params.musicStartSec, trim = values.musicTrim, fadeInSec/fadeOutSec = params.fadeInSec/fadeOutSec, loop = params.loop, duck = params.duck, gain = params.musicGain (0-1.5, inside the model's 0-2), name = musicFile.name.
- values.sfx becomes items with the same id/gain/offset/trim/fades/loop/duck and track 0 (the old format has no track).
- Today's music lands as one item on track 0 at its exact offset, trim, fades, loop, duck and gain; today's effects land as items on track 0 with their ids and values. No audio moves: the same samples, offsets, trims, fades, loop and duck reach the plan.
- Old in-memory session (mixSession.js SESSION_FIELDS): the same conversion from musicRef/musicTrim/params/sfxClips/sfxBuffersRef.
- Save after migration writes the new shape; the old shape stays readable by the same reader for one release. The migration must not claim more than today: SFX and video buffers are memory-only and are not restored from a saved record (applySavedMix MixerPanel.jsx L3470-3545 warns today), so the music File must stay in the record and effect files need a decision (§8 q7).

## 3. Preview and export from one plan

buildClipPlan({items, voiceLength, rate}) in NEW mixClipPlan.js returns per item {id, track, startSec, endSec, fadeInPoints, fadeOutPoints, duck, loop, gain} plus the mix length. The live engine consumes the same plan (setPlan -> schedule each item) and renderMix consumes the same plan (renderItems -> one bus). One schedule, two sinks. A test feeds one input to both and asserts the per-item start/end/fade/duck/gain and the mix length equal mixTimeline.js mixSeconds. No special music path at the end: the music item is an item.

## 4. Module layout: what moves out and to what

NEW: src/mixClips.js (~200) item type, normalizeItem, addItem, removeItem, updateItem, totalSeconds, packRows, track limits - moves mixSfx.js and mixSfxLane.js limits/placement/duplicate/group move. src/mixClipPlan.js (~180) buildClipPlan and per-item schedule/fades/duck - moves the music branch of mixPlan.js and mixSfxPlan.js. src/mixClipsRender.js (~120) renderClipsBus - moves mixSfxRender.js and the music path of mixDown. src/mixClipsSave.js (~140) migrateSaved/parseSession - the only reader of old fields.
Moves out of MixerPanel.jsx: musicClipState/musicTrim/params music fields/sfxClips/sfxBuffersRef become one items state plus one buffers Map; the two lane JSX blocks, their drag/commit handlers, applyEffectFiles/removeMusic/removeAllSfx, the box-select block list and the lane drawing calls become one lane block. mixerGestures.js gets one generic createClipDrag replacing createTrimDrag/createFadeDrag/createBlockDrag for clips; mixerDraw.js one drawClipLane replacing drawMusicLane/drawSfxLane. mixEngine.js setPlan+setSfx becomes setClips(items, plan); mixExport.js/mixCore.js take the item list; mixSession.js SESSION_FIELDS swaps the music/sfx fields for items/buffers; mixSaveModel.js keeps the old reader and writes the new shape.

## 5. Stages (each one batch task; the app works fully after every)

Stage 1 (pure): NEW mixClips.js, mixClipPlan.js, mixClipsSave.js + behaviour tests. Deletes nothing. Existing suite unchanged. MixerPanel 4082 (no change). Live: none visible; owner runs the suite.
Stage 2 (model in the panel, two lanes): MixerPanel.jsx, mixerGestures.js, mixSession.js, mixSaveModel.js reader, tests. Deletes musicClipState/musicTrim/sfxClips/sfxBuffersRef and the per-lane handlers. Retarget lane source tests; new migration tests. MixerPanel -400..-500. Live: load a mix with music + SFX; offsets, rows, loop, duck and export must match the old build.
Stage 3 (engine and export on one plan): MixerPanel.jsx, mixEngine.js, mixExport.js, mixCore.js, mixClipPlan.js, tests. Deletes the separate setSfx/setPlan music path. mixEngineSfx, mixSfxExport, mixCore, mixExport and a plan-equality test. MixerPanel -50..-100. Live: play and export with music + SFX; compare duration and loudness with the stage-2 build.
Stage 4 (one lane, six tracks): MixerPanel.jsx, App.css, tests. Deletes the two lane blocks in favour of one six-row lane and the music/SFX lane JSX. Retarget lane layout/height/box tests. MixerPanel -100..-200. Live: six rows, drag across tracks, per-track limits, no overflow.
Stage 5 (persistence): MixerPanel.jsx, mixClipsSave.js, mixSaveModel.js, mixSession.js, tests. Keeps the old restore branches as the reader. Migration tests with a gold old record; save/reload a new mix. MixerPanel -100. Live: reload an old saved mix and an old session; verify positions and no loss; save/reload a new mix.
Stage 6 (cleanup): MixerPanel.jsx, mixerGestures.js, mixerDraw.js, mixEngine.js, mixExport.js, mixCore.js, mixSession.js, mixSaveModel.js, tests. Deletes mixSfx.js, mixSfxLane.js, mixSfxPlan.js, mixSfxState.js, mixSfxRender.js, mixSfxRows.js and dead music state/CSS/keys. Full suite retarget. MixerPanel -300. Live: full Mixer pass: add/move/duplicate/trim/fade/loop/duck/undo/redo/export/save/reload.

## 6. Code quality gate for every stage

- One source of truth per rule: limits in mixClips.js, snap in mixSnap.js, drag maths in mixDrag.js/mixerGestures.js, fades in one place; no music-only or SFX-only copy of a shared rule.
- No duplicated music/effect code left: after each stage grep MixerPanel.jsx for musicInfo/musicTrim/params.music/sfxClips/sfxBuffers; only mixClipsSave.js may name the old fields.
- No unused state, props, imports, CSS or exports: sweep each removed name across src and tests, run the App.jsx duplicate check, delete dead CSS only when no test pins it.
- No move mixed with a behaviour change: moves keep bodies byte-identical; a behaviour change is its own stage.
- MixerPanel.jsx does not grow: net lines must fall or hold; a stage that grows it is split.

## 7. Risks

- Saved mixes: the old record holds a music File but no effect or video files, and SFX are not restored today (MixerPanel.jsx L3540). The migration must keep exact positions and must not silently drop effect files; storing effect files is q7.
- Preview/export differences: today the engine and renderMix read the same data through different shapes (MixerPanel.jsx L2201 vs L1014); one plan must be tested on a case that can differ (loop + duck + range + an SFX at another rate).
- Playback speed with many clips: the engine schedules one source per clip per play and rebuilds on setSfx (mixEngine.js scheduleSfx/setSfx); 96 clips means many sources and re-scheduling. Measure scheduling time and consider one bus per track.
- Migration decode: the stored music File may fail to decode at the new voice rate; keep the exact reason (mixLoad.js).
- Limits: 16 clips / 120 s / 2 rows are global today (mixSfxLane.js); six tracks need per-track limits (q5).
- Range/export: export renders then slices (MixerPanel.jsx L1025-1033); the 660 s cap (mixTimeline.js MAX_MIX_SECONDS) must not change.

## 8. Open questions (owner decides; I recommend, I do not decide)

1. Ducking per clip or per track? (a) per clip via item.duck at plan level; (b) per track, one duck per track; (c) keep lane-wide until the merge. Recommendation: (a) the model already carries duck. Depends on: stages 1, 3, 4.
2. Looping? (a) per item until the mix end, fade-out at the mix end (today's music); (b) a fixed count or the item's own end; (c) a track loop flag. Recommendation: (a) per item, as mixPlan.js L102 does. Depends on: 1, 3, 4.
3. Overlaps on one track? (a) allow and sum, rows are layout only (today's SFX); (b) reject or overwrite a third overlap; (c) cap overlaps per track. Recommendation: (a) with a visible overlap warning. Depends on: 1, 4, 5.
4. Track mute, solo and volume? (a) per-track mute/solo/volume only; (b) per-track mute/solo/volume plus per-clip gain (the model has it); (c) per-clip mute/solo only. Recommendation: (b), solo counting non-soloed tracks. Depends on: 2, 3, 4.
5. Limits? (a) one global 16 clips / 120 s like today; (b) per-track 16/120 plus a global 96/600; (c) per-track 8/60 plus a global 600. Recommendation: (b), file limits unchanged (10 MB SFX, 30 MB music, 60 s clip, 600 s file). Depends on: 1, 4, 5.
6. What "adjust together" does when selected values differ? (a) move/duplicate together and a trim/fade/gain/duck change applies to every selected item (last value wins); (b) move together, trim/fade/gain apply only to the pressed item; (c) move together and open a per-item list for edits. Recommendation: (a) for move/duplicate, (b) for edits until a multi-edit UI exists. Depends on: 2, 4.
7. Where do effect files live in a saved mix? (a) store each File like the music File so all restore; (b) keep today's "choose again" for effects; (c) store the mix but not the files. Recommendation: (a), the music File is already stored. Depends on: 5, 6.