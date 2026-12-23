# Mixer six-track lane plan (20261223-4, revised)

The 20261223-3 decisions replace the seven open questions of the 20261223-2 plan. The 20261223-4 decisions override the 20261223-3 text where they apply; they are listed at the end of this section. This is a specification: nothing in it is implemented yet. Counts are wc -l. Every claim names the file and function that proves it, or is marked UNPROVEN.

## 1. Decisions

1. Six equal tracks 1-6; each has volume 0-1.5 and mute; no solo. The lane grid is .mixer-lanes with --mixer-lane-count 3 (+1 video) at MixerPanel.jsx L3624; the old 2-row SFX model is SFX_MAX_ROWS 2 in mixSfxLane.js L12 and packRows in mixSfx.js L87-105.
2. Each clip has its own loop and duck, both false for a new clip. mixSfx.js normalizeSfxClip L26-52 and newSfxRecord in mixSfxLane.js L64-78 default both false.
3. With several clips selected, only move, duplicate and delete act on all; trim, fade, duck and loop act on one clip. Group move/duplicate/delete are onSfxBlockDown/Move/Up at MixerPanel.jsx L1695-1836; trim L1838-1905 and fade L1907-1961 take one record. No per-clip loop/duck control exists today (the lane toggles are L3678-3683).
4. One clip toolbar acts on the last pressed clip and shows its name. New UI; today the only clip controls are the SFX header MixerPanel.jsx L3657-3685 and the MUSIC header L3873-3921.
5. Two clips on one track may overlap by at most 2 s. The overlap is an equal-power crossfade from one function used by preview and export; it replaces the first clip's fade-out and the second's fade-in inside the overlap; stored fade values do not change. Today fades are per clip in renderSfxBus mixSfxRender.js L19-60 and sfxSchedule mixSfxPlan.js L79-126; no crossfade exists.
6. A longer overlap, three clips at one moment, or one clip inside another is refused with a visible reason; a group move that would cause this moves nothing. Today fitMove mixSfxLane.js L239-251 checks only the 2-row count; there is no overlap or containment rule.
7. A looping clip plays to the mix end and occupies its track until then. sfxSchedule mixSfxPlan.js L101 uses durationSec - startSec for a loop; rowsNeeded mixSfxLane.js L161-171 extends a loop to durationSec; renderSfxBus L39 loops to the mix end.
8. One file limit: 30 MB and 600 s. At most 24 clips and 900 s of decoded audio in total. No separate music and effect limits. Today mixLoad.js L3-4 has 30 MB/600 s for music; mixSfxLane.js L9-12 has 10 MB, 60 s per clip, 120 s total, 16 clips and 240 s retained for effects.
9. Saved mixes store every clip's file. Today buildSavedRecord MixerPanel.jsx L3359-3367 stores only musicFile; SFX files are memory-only and applySavedMix L3540 warns they were not saved.

### 20261223-4 overrides

- Old musicGain is track 1 volume and the music clip gain is 1; effect clip gains stay. voiceGain and videoDuck stay as the voice and video settings; there is no voice track among the six, and every other params field has its own row in section 3.
- No migration of old in-memory sessions and no parseSession; undo history is never migrated. Clips carry a sourceId, duplicates share it, and decoded buffers and saved files are keyed by sourceId and counted once. Only audio kept for undo counts toward the 900 s; the oldest unused source is dropped first and a live clip is never dropped.
- Every edit that can change placement (add, move, duplicate, trim, loop) is validated by one function, validatePlacement in mixClips.js; buildClipPlan calls it and adds no rule of its own.
- When two clips overlap, the whole fade-out of the first and the whole fade-in of the second are ignored in the plan and the equal-power crossfade covers the overlap; stored values stay. This closes risk 6.
- Stage 2 has one temporary adapter, in MixerPanel only; setPlan and setSfx are removed there. Stage 3 says what the two lane headers do with per-clip duck and loop and what duck a newly added clip gets. Stage 4a enforces the placement rules; it is a behaviour change, not a move. Tracks are labelled 1 to 6 only, and stage 5 retargets tests; it never keeps dead code because a test reads it.

## 2. Data shape

Clip (one item on any track):
- id: non-empty string, unique; default clip-N.
- name: string, trimmed, max 80 chars; default the file name. mixSfx.js normalizeSfxClip L41 caps 80; newSfxRecord L70 caps 40. Stage 1 must use one cap; recommend 80.
- sourceId: string; the file identity. Duplicates of a clip share it, so their decoded audio and saved files are counted once.
- track: integer 1-6; default 1; an add uses the lane it was dropped on, else 1.
- offsetSec: number 0..mix duration, 0.001 rounded; default 0.
- trimStartSec/trimEndSec: numbers within 0..fullSec, at least 0.1 s apart (MIN_TRIM_SECONDS mixTrim.js L3, clampTrim L7-22); default 0/fullSec.
- gain: 0-2; default 1.
- fadeInSec/fadeOutSec: 0..trimmed length, 0.01 step; default 0.
- loop: boolean; default false.
- duck: boolean; default false.
- fullSec: number >= 0, the decoded file length; stored in the record, derived from the file on add.
- buffers: a Map by id in memory, never saved (today sfxBuffersRef MixerPanel.jsx L242; mixSession.js L9-36 carries sfxBuffers).

Track:
- track: integer 1-6.
- volume: 0-1.5; default 1.
- mute: boolean; default false.
No solo.

Invariants: on any track at any moment at most 2 clips; if 2, their overlap <= 2 s; no clip contained in another; a looping clip runs to the mix end and occupies the track to then. Mix length = max(voice length, last non-looping end), looping clips ending at the mix end; capped by MAX_MIX_SECONDS 660 (mixTimeline.js L3, mixSeconds L11-22) and the voice by 600 s (mixPlan.js L3). 24 clips; 900 s summed fullSec (decoded, not trimmed); one file 30 MB/600 s. Only audio kept for undo counts toward the 900 s; the oldest unused source is dropped first and a live clip is never dropped. Clips and saved files are keyed by sourceId, so duplicates count once.

## 3. Migration from v1

Old record: {version:1, ...JSON-safe SESSION_FIELDS, musicFile, hadVideo, hadEffects, pushedClips}. SESSION_FIELDS is mixSession.js L9-36; buildSavedRecord is MixerPanel.jsx L3359-3367; applySavedMix is L3470-3545; fromSavedMix is mixSaveModel.js L58-73.

| Old field | New place | Why |
| --- | --- | --- |
| scope | kept: the loaded audio scope | decides which source is restored (applySavedMix L3480-3496) |
| voiceInfo, voice, music, musicInfo, sfxBuffers | dropped from the saved record | Float32Array/Map are not JSON-safe (mixSaveModel.js L15-21); the voice/music are regenerated or re-decoded, SFX buffers were never restored (L3540); kept in a session snapshot (mixSession.js L9-36) |
| musicTrim | the music clip trimStartSec/trimEndSec | default 0/full file |
| params.musicStartSec | the music clip offsetSec | the music starts later in the timeline |
| params.musicGain | track 1 volume; the music clip gain is 1 | the old music gain is the track level, not the clip (20261223-4 decision 1) |
| params.fadeInSec | the music clip fadeInSec | default 0 |
| params.fadeOutSec | the music clip fadeOutSec | default 0 |
| params.loop | the music clip loop | default false |
| params.duck | the music clip duck | default false |
| params.voiceGain | kept: the voice setting | there is no voice track among the six (decision 2) |
| params.videoDuck | kept: the video setting | the video stays outside the six tracks |
| history | dropped | undo history is never migrated; a restored mix starts a fresh history (decision 3) |
| sfxClips | items on tracks 2/3 by packRows (mixSfx.js L87-105, placement mixSfxLane.js L179-231); id/name/offset/trim/fades/gain/loop/duck carried; each clip's sourceId is its clip id (the old format has no shared sourceId); the lane duck becomes each clip's duck; the lane volume becomes tracks 2 and 3 volume | the old format has no track |
| sfxMasterGain | dropped; replaced by track 2 volume and track 3 volume | both get the old lane gain |
| sfxDuck | dropped; replaced by each effect clip's duck | every effect clip gets the old lane value |
| range | kept: the selection range | not a clip |
| loopPlay | kept: playback loop for the range | not a clip loop |
| browserOpen, mixView | kept: panel UI and view | unchanged |
| videoFile, videoName, videoDuration | dropped from the saved record | File not JSON-safe; the video is re-selected; the hadVideo warning stays (L3540) |
| videoOffset, videoMuted, videoVolume, videoAudioRemoved | kept as the video bus settings | the video stays outside the six tracks; not a clip |
| position | dropped | applySavedMix restores the position from mixView (L3499-3502), never from position; dead on restore today |
| blockOffsets | kept for the clips scope | applied to pushedClips (L3503-3506); not a lane clip |
| musicFile | the music clip's file, keyed by the music clip's sourceId | today at record level; v2 stores one file per clip keyed by clipId |
| hadVideo, hadEffects | kept as flags | drive the "choose again" warning (L3540) |
| pushedClips | kept as clips-scope metadata (scopeValue/rate) for the scope mismatch | the clip list is the parent's current clips scope, not restored from the record; the arrangement audio is regenerated |
| version | 2; the reader accepts 1 and 2 | v1 migrates, v3+ rejected (mixSaveModel.js L58-73) |

New v2 record: {version:2, ...values, files: {clipId: File}}. Files sit outside values (like musicFile today, buildSavedRecord L3359-3367) so mixSaveModel's JSON-only rule (L15-21) still applies to values; the reader reads files separately and re-decodes each clip. Old v1 has musicFile only and no effect files: effect items restore with their settings but no audio, and the app shows the exact current warning "Video and sound effects were not saved. Choose them again." (MixerPanel.jsx L3541), with those clips marked missing until the owner chooses the files again. The code shows no better path today, so the warning stays.

## 4. Preview and export from one plan

buildClipPlan({items, tracks, voiceLength, rate, mixDurationSec}) in mixClipPlan.js returns per item {id, track, startSec, endSec, fadeInPoints, fadeOutPoints, duck, loop, gain, crossfade} and the mix length. mixEngine.js (setPlan/setSfx L113-192, scheduleMusic/scheduleSfx L237-270) and mixExport.js renderMix L9-41 with mixCore.js mixDown L10-126 and mixSfxRender.js renderSfxBus L19-60 consume the same plan. crossfadePoints(overlapSec, stepSec) is the one crossfade function: the engine schedule and the renderer call it with the same overlap and step; a test feeds one case to both and compares per-item start/end/fade/duck/gain and the mix length with mixTimeline.js mixSeconds. Loop and duck are per item, so the music-only branch disappears. Every placement edit calls validatePlacement in mixClips.js and buildClipPlan adds no rule of its own; inside an overlap the earlier clip's effective fade-out and the later clip's effective fade-in are 0 and the crossfade covers the overlap, while stored fade values stay unchanged.

## 5. Stages

Stage 1 - pure modules and tests. Nothing wired; the app is unchanged.
Files: new src/mixClips.js (~230), src/mixClipPlan.js (~180), src/mixClipsSave.js (~140); tests/mixClips.test.mjs, tests/mixClipPlan.test.mjs, tests/mixClipsSave.test.mjs.
NEW exports: mixClips.js - TRACK_COUNT 6, MAX_CLIPS 24, MAX_CLIP_SECONDS 600, MAX_CLIP_BYTES 31457280, MAX_TOTAL_SECONDS 900, MAX_OVERLAP_SECONDS 2, CLIP_NAME_MAX 80, FADE_STEP 0.01, the reason builders (clipLimitReason, clipSecondsReason, clipBytesReason, totalSecondsReason, overlapReason, threeReason, containReason, beyondMixReason, missingReason, moveDeltaReason, updateMissingReason, moveMissingReason, duplicateMissingReason, trackReason), normalizeClip(raw) -> clip, addClip(list, raw, voiceLength, size) -> {list, error}, updateClip(list, id, patch, voiceLength) -> {list, error}, removeClips(list, ids) -> {list, error}, moveClips(list, ids, deltaSec, voiceLength) -> {list, error}, duplicateClips(list, ids, deltaSec, voiceLength) -> {list, error}, clipLength(clip) -> number, clipEnd(clip, mixDurationSec) -> number, mixEnd(list, voiceLength) -> number, totalDecodedSeconds(list) -> number, pruneSources(sources, liveIds, maxSeconds) -> ids, validatePlacement(list, clip, mixDurationSec) -> {ok, reason}, normalizeTracks(raw) -> tracks. mixClipPlan.js - buildClipPlan(args) -> {items, durationSec, rejections}, crossfadePoints(overlapSec, stepSec) -> {a, b}. mixClipsSave.js - migrateSaved(raw) -> {values, files, warnings} | null; no parseSession (decision 3).
Deleted: nothing.
Tests: 25th clip refused; 600.001 s file and 900.001 s total refused; 2.001 s overlap refused while exactly 2 s is ok; three clips at one moment refused; containment refused; a loop ends at the mix end and occupies the track; crossfadePoints at 0/mid/end has a 1->0 and b 0->1 with a^2+b^2 = 1; v1 migration puts music on track 1 and effects on 2/3 by packRows, sets both track volumes to sfxMasterGain and every effect duck to sfxDuck, and leaves offsets/trims/fades/gains unchanged; a v1 record with effects warns and omits those files; v2 with files restores them; v3 returns null.
Must not change: no app behavior; the existing suite stays green.
Live check: none visible; the owner runs npm test.
Size: fits one batch (~550 new lines plus tests).

Stage 2 - engine and export take clips and tracks; MixerPanel converts its current state through one temporary adapter; output unchanged.
Files: src/mixEngine.js (setClips(items, tracks) replaces setPlan/setSfx, which are removed, not kept as adapters), src/mixExport.js (renderMix takes items/tracks), src/mixCore.js (mixDown takes the clips bus built by the renderer), new src/mixClipsRender.js (~120) with renderClipsBus({clips, rate, totalSec, duckEnv}) and the music path, src/mixClipPlan.js (buildClipPlan used by both), src/MixerPanel.jsx (the one temporary adapter only: build items/tracks from musicInfo/musicTrim/params/sfxClips/sfxBuffersRef and pass them; no UI change; no other file holds an adapter).
NEW exports: mixEngine.js - setClips(items, tracks), keeping load/play/pause/seek/getPosition/getState/setVolume/setOnEnd/close; mixExport.js - renderMix({items, tracks, voice, rate, ...}); mixClipsRender.js - renderClipsBus, renderMusicClip; mixClipPlan.js - buildClipPlan (used here).
Deleted: nothing yet; mixSfxPlan.js and mixSfxRender.js stay as per-clip helpers until stage 5.
Tests: a fixture with music + 2 SFX (offset/trim/fade/loop/duck, one at another rate) through the new engine and export; compare duration, peak and per-clip gains with the current mixEngine/mixExport/mixCore output from a golden of today's build; mixEngineSfx, mixSfxExport, mixCore, mixExport still pass.
Must not change: sample output; no UI change; the 660/600 s caps unchanged.
Live check: play and export a music+effects mix; compare duration and loudness with the stage-1 build.
Size: one batch; the adapter is removed in stage 3.

Stage 3 - state, session and save format change together; still two lanes (track 1 shown as music, tracks 2/3 as effects); remove the adapter.
Files: src/MixerPanel.jsx (items/tracks state, migration on load, new buildSavedRecord/applySavedMix), src/mixSession.js (SESSION_FIELDS items/tracks/files), src/mixSaveModel.js (SAVE_VERSION 2, a files section outside values, v1 reader), src/mixClipsSave.js (migration wired), tests/mixSaveModel.test.mjs (retargeted), tests/mixSession.test.mjs, new migration tests.
NEW exports: mixSaveModel.js - SAVE_VERSION 2, fromSavedMix accepts 1/2 and returns {values, files} or null for v3; mixSession.js - SESSION_FIELDS with items/tracks/files; mixClipsSave.js - migrateSaved used by the panel.
The two lane headers edit per-clip loop and duck: the music header edits the music clip's loop and duck, the effects header edits the selected effect clip's loop and duck (multi-select edits one clip for loop/duck, per decision 3), and a newly added clip gets loop false and duck false.
Deleted: the adapter; the old music/sfx split in the saved record (the fields move per the table).
Tests: a v1 gold record with music + 2 effects round-trips with every offset/trim/fade/gain/loop/duck; a v2 round trip with files; save/reload a new mix with no loss; a v1 record with effects restores the items and shows the exact warning with those clips missing; history is not restored on a saved mix; the mixSaveModel test that pins a version+1 rejection is retargeted to v3 (name the test).
Must not change: every offset/trim/fade/gain/loop/duck; old saves readable; no audio moves.
Live check: open an old saved mix with music and effects; confirm every offset/trim/fade/loop/duck/gain and the warning for old effect files; save/reload a new mix.
Size: the largest stage; one batch because state, session and reader must land together or old saves become unreadable.

Stage 4a - six-track lane, shared gestures, track headers, lane drawing; enforces the placement rules.
Files: src/MixerPanel.jsx (one lane block, six rows, track headers, shared drag/commit handlers), src/mixerGestures.js (one createClipDrag replacing createTrimDrag/createFadeDrag/createBlockDrag), src/mixerDraw.js (one drawClipLane), src/App.css (six-row lane), tests (lane layout/height/box/headers/drag retargeted).
NEW exports: mixerGestures.js - createClipDrag(clip, tracks, handlers) -> drag handle, replacing the three creators; mixerDraw.js - drawClipLane(canvas, items, tracks, view).
This is a behaviour change, not a move: the lane refuses a >2 s overlap, three clips at one moment and containment with the exact reason, refuses a group move that would cause any of them and moves nothing, and extends a loop to the mix end.
Deleted: the two lane JSX blocks and the per-lane drag handlers; the 2-row SFX_MAX_ROWS layout.
Tests: six rows equal height; drag across tracks; per-track limits; selection and group move/duplicate/delete; keyboard; undo/redo; preview; export unchanged; box select now targets the six-track lane instead of the SFX lane only (today MixerPanel.jsx L424-616 and mixBoxSelect.js).
Must not change: selection, move/duplicate/delete, keyboard, undo/redo, preview, export; no overflow at 1600x900 and 1366x768.
Live check: six rows, drag across tracks, per-track limits, headers and volume/mute; no overflow at both sizes.
Size: one batch.

Stage 4b - clip toolbar and crossfades.
Files: src/MixerPanel.jsx (toolbar on the last pressed clip with its name; loop/duck; refusal messages; crossfade visuals), src/mixClipPlan.js (crossfade enforcement in buildClipPlan), tests/mixClipPlan.test.mjs, tests/mixerClipToolbarSource.test.mjs, tests/mixerCrossfadeSource.test.mjs.
NEW exports: MixerPanel.jsx - lastClipId state and the toolbar handlers (component-level, not exported); mixClipPlan.js - buildClipPlan refuses a >2 s overlap, three clips at one moment or containment with a reason, and a group move that would fail returns the reason and moves nothing.
Deleted: nothing.
Tests: the toolbar acts on the last pressed clip and shows its name; multi-select trim/fade/gain/duck/loop edits one clip; loop/duck off for a new clip; >2 s, three-way and containment refusals with the exact reason; a refusing group move keeps the old offsets; preview/export crossfade parity with the same points and sum of squares 1.
Must not change: the 4a lane behavior and the six-row layout.
Live check: toolbar shows the last clip name; >2 s overlap refused; three-way/containment refused; a refusing group move moves nothing; crossfade visible and export matches preview.
Size: one batch; split from 4a because the lane structure and the editing controls fail for different reasons and MixerPanel.jsx must not grow.

Stage 5 - delete old modules, state, CSS and tests of removed code. Tracks are labelled 1 to 6 only.
Files: delete src/mixSfx.js, src/mixSfxLane.js, src/mixSfxPlan.js, src/mixSfxState.js, src/mixSfxRender.js, src/mixSfxRows.js (if no test pins it), the music-only state/CSS/keys in src/MixerPanel.jsx and src/App.css; retarget the lane source tests.
NEW exports: none (deletion).
Deleted: those modules and the old state/CSS/tests.
Tests: full suite green after retarget; no dead exports (grep each removed name across src and tests); the App.jsx duplicate check clean; each mixSfx*.test.mjs is deleted or retargeted to the new modules (name each). Stage 5 retargets tests and never keeps dead code because a test reads it.
Must not change: behavior; the six-track app works end to end.
Live check: full Mixer pass - add/move/duplicate/trim/fade/loop/duck/undo/redo/export/save/reload on six tracks, with an old v1 save and a new v2 save.
Size: one batch if the deletions are contained; otherwise split by module group and say why.

## 6. Code quality gate

- One source of truth per rule: limits in mixClips.js, snap in mixSnap.js, drag maths in mixDrag.js/mixerGestures.js, fades and the crossfade in mixClipPlan.js/mixClipsRender.js; no music-only or SFX-only copy. One placement rule: every placement edit calls validatePlacement and the plan and renderer repeat no limit or reason.
- No duplicated music/effect code: after each stage grep MixerPanel.jsx for musicInfo/musicTrim/params.music/sfxClips/sfxBuffers; only mixClipsSave.js may name the old fields during migration, and stage 5 removes those names.
- No unused state, props, imports, CSS or exports: sweep each removed name across src and tests, run the App.jsx duplicate check (expect no output before "dup check done"), delete dead CSS only when no test pins it.
- No move mixed with a behaviour change: moves keep bodies byte-identical; a behaviour change is its own stage (4a moves, 4b adds the toolbar/crossfade).
- MixerPanel.jsx does not grow: net lines must fall or hold (it is 4082 today, inventory section 5); the stage-2 adapter is temporary and removed in stage 3.
## 7. Remaining risks

1. Old saves: v1 stores a music File and no effect/video files (buildSavedRecord L3359-3367; applySavedMix L3540). Migration must keep exact positions and not silently drop effect files; v2 stores every clip file, but mixSaveModel's JSON-only rule (L15-21) must extend to the files section without changing the values rule. The current tests pin the drop of musicFile/voice/sfxBuffers (tests/mixSaveModel.test.mjs L16-27, L45-62) and must be retargeted when SAVE_VERSION changes; the plan names that.
2. Preview/export parity: today the engine and renderMix read the same data through different shapes (MixerPanel.jsx L2201-2249 vs L1014-1033; mixEngine.js setPlan/setSfx L113-192; mixExport.js L9-41). One plan must be tested on a case that can differ: loop + duck + overlap + an SFX at another rate (the engine skips clips whose rate != voiceRate, mixEngine.js L200).
3. Looping clips: the engine schedules a loop source with loopEnd = musicSec (mixEngine.js L263-267) and the plan extends it to the mix end; many loops mean more scheduling and rebuilds. Measure before stage 4.
4. Migration decode: the stored music File may fail to decode at the voice rate; keep the exact reason (mixLoad.js L31-61).
5. Limits: 900 s decoded vs the 660 s timeline cap (mixTimeline.js L3) and the 600 s voice cap (mixPlan.js L3). The 900 s budget bounds decoded memory, not the timeline, and never binds for a mix that plays; if the owner meant timeline length, the two caps conflict and the decision needs a second answer.
6. Crossfade edge: closed by the 20261223-4 decision 7. The plan ignores the first clip's fade-out and the second's fade-in inside the overlap and crossfades across it, so no tail goes silent and stored values stay; the earlier recommendation to reject such a placement is withdrawn.
7. Track names: the decisions give no names for tracks 4-6. Recommendation: headers show the number and, for 1-3, the current role (Music / Effects); no user names.