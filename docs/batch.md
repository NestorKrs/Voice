Batch ID: 20261223-4
Status: DONE 0.2.372-beta 2026-12-23

Six-track Mixer, Stage 1: pure modules and tests. Five tasks, in order. Halt on the first failure; Task 5 still runs.

Read AGENTS.md, docs/handoff.md, docs/lessons.md, docs/mixer-lanes-plan.md and this whole file. Read every existing module you import from, in full. Read the version from package.json. Trust the code over docs. Do not ask.

RULES
- Nothing is wired: no existing file under src changes, and no existing test changes.
- Only pure .js: no React, DOM, Web Audio objects, storage, clock or randomness. Ids are passed in or derived from the list.
- Never mutate an input. Return new objects.
- One source of truth: import existing helpers and constants (trim, packRows, row placement); do not copy them. Each new limit and reason string is an exported constant, defined once.
- No unused export, parameter or variable. An export is used by another new module or by a test.
- Each new file is at most 250 lines. If more is needed, halt and say why.
- Times are compared at 0.001 s so rounding never decides a limit.
- Tests check behaviour and exact reasons, not source text.

## Task 1: correct docs/mixer-lanes-plan.md (max 160 lines)
These override the current text. Fix every place they affect.
1. Old musicGain becomes track 1 volume; the music clip gain is 1. Effect clip gains stay.
2. voiceGain and videoDuck stay where they are as voice and video settings. There is no voice track among the six. Every other params field gets a row in the table.
3. No migration of old in-memory sessions; remove parseSession. Undo history is never migrated.
4. Clips have a sourceId. Duplicates share it. Decoded buffers and saved files are keyed by sourceId and counted once.
5. Audio kept only for undo counts toward the 900 s; the oldest unused source is dropped first. Live clips are never dropped.
6. Every edit that can change placement (add, move, duplicate, trim, loop) is validated by one function in mixClips.js. buildClipPlan does not repeat the rules.
7. When two clips overlap, ignore the whole fade-out of the first and the whole fade-in of the second, and crossfade across the overlap. Stored values stay. This closes risk 6.
8. Stage 2 has one temporary adapter, in MixerPanel only; setPlan and setSfx are removed there.
9. Stage 3 must say what the two lane headers do with per-clip duck and loop, and what duck a newly added clip gets.
10. Stage 4a enforces the placement rules. It is a behaviour change, not a move.
11. Tracks are labelled 1 to 6 only. Stage 5 retargets tests; it never keeps dead code because a test reads it.

## Task 2: src/mixClips.js and tests/mixClips.test.mjs
1. Clip and track shapes as in the plan, plus sourceId; name cap 80.
2. normalizeClip, normalizeTracks, clipLength, clipEnd, mixEnd, validatePlacement, addClip, updateClip, removeClips, moveClips, duplicateClips, totalDecodedSeconds, pruneSources.
3. Every edit returns {list, error}. On error, list is the input list unchanged. Group edits are all or nothing.
4. The mix end is computed from the candidate list and voice length, so an edit that lengthens the mix also re-checks looping clips.
5. Test each limit just under, exactly at and just over: overlap 2 s, 24 clips, 600 s, 900 s. Also 30 MB, three at once, containment, a loop blocking a later clip, turning loop on into a refusal, a refused group move, and duplicates counted once.

## Task 3: src/mixClipPlan.js and tests/mixClipPlan.test.mjs
Depends on: 2
1. crossfadePoints(overlapSec, stepSec): first cos(t*pi/2), second sin(t*pi/2), t from 0 to 1, both ends included.
2. buildClipPlan returns, per clip, start, end, effective fades, crossfades, duck, loop, clip gain and track volume (0 when muted), plus the mix length.
3. Test: squared gains sum to 1, joined fades ignored then restored when apart, crossfades at both ends of one clip, mute, loop to mix end, empty list.

## Task 4: src/mixClipsSave.js and tests/mixClipsSave.test.mjs
Depends on: 2
1. migrateSaved(raw) reads saved version 1 and 2 and returns {values, files, warnings}; anything else returns null. It does not change mixSaveModel.js.
2. Music: track 1. Effects: tracks 2 and 3, using the same row rule the panel uses today; name the function in the report. Track volumes and clip duck as in the plan.
3. Build the version 1 fixture from the field names buildSavedRecord really writes.
4. Test: every offset, trim, fade, gain, loop and duck unchanged; no music; no effects; missing effect files warn and keep the clips; a version 2 round trip; version 3, null and junk return null without throwing.

## Task 5: docs [ALWAYS]
Update docs/handoff.md (max 80 lines) and add the three modules to docs/codebase-map.md as "tests only".

Bookkeeping once: one PATCH bump, CHANGELOG lines, backup counter +1, set the Status line.
There is nothing to check live in this stage; say so.
End with the vship line "Six track Mixer stage 1: clip rules, plan and migration" and the vdocs line "Six track plan corrections and handoff".
