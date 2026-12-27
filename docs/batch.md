Batch ID: 20261227-4
Status: READY

REPAIR THE SIX-TRACK MIXER. Six tasks, in order. This replaces all earlier unfinished Mixer batches.

NO REVIEW: skip the whole review handoff. Write "Review: skipped (owner)".

## Read first, in full
AGENTS.md, this file, docs/mixer-lanes-plan.md, src/MixerPanel.jsx, src/mixerGestures.js, src/mixerDraw.js, src/AudioLibrary.jsx, src/mixEngine.js, src/mixSession.js, src/mixSaveModel.js, src/mixSaveV2.js, src/mixClips.js, src/mixClipPlan.js, src/mixClipsSave.js, and every file in docs/reference/.
docs/reference/*.txt is the code from BEFORE the six-track change. It is the record of how the Mixer behaved. Never edit or import it. There is no git here.

## Observed by the owner (0.2.374, working tree)
1. The Mixer says "No voice loaded" and "Load a voice first", although the voice exists in Script and Parts 1-6 show as ready.
2. Only tracks 1 and 2 are visible. The other rows are pushed out of view behind the audio library.
3. The last report says mixerGestures.js now has only createPlayheadDrag, so trim, fade and clip drag may be gone.
These are symptoms, not causes. Find the causes.

## Product rules (decided; do not change)
- Voice lane, six equal tracks labelled 1-6, video lane when a video is loaded.
- Any audio file on any track. Each track: volume and mute. No solo.
- Each clip: its own loop and duck, off when new.
- Multi-selection: only move, duplicate and delete act on all.
- Overlap on one track: up to 2 s, equal-power crossfade, joined fades ignored while overlapped. Longer, three at once, or containment is refused with a reason.
- Limits and reason strings come from src/mixClips.js.
- One library add button: at the playhead, on the first track with room.
- Version 1 mixes stay loadable and are backed up before being overwritten.
- Removed on purpose, and nothing else: the separate music and effects lanes, the header buttons remove all, duck and loop, the second library button, the two-row limit, separate music and effect limits.

## Proof rules
- Each checklist item is PASS, FAIL or UNPROVEN.
- PASS needs a real browser action on the built app, with what you did and what you measured.
- A build, lint, unit test or source search is never PASS for behaviour.
- Browser setup: a dummy key; answer every openrouter.ai request with a generated WAV; block all other external requests. Zero real requests. Use generated audio files of different lengths.
- Viewports: 1920x1030 and 1600x900, audio library visible.
- Save screenshots to docs/evidence/.
- If no browser can run, say so in the first line of the report and mark behaviour UNPROVEN.

## Code rules
- Fix root causes. No timeouts, retries, swallowed errors or duplicated state to hide a symptom.
- One source of truth: clips and tracks. Everything else is derived. All six tracks use one render path and one set of handlers. No "if track is 1".
- Logic lives in pure .js modules with behaviour tests; MixerPanel wires it. New files are at most 250 lines and new functions about 60.
- No unused code, imports, props, state or CSS. No commented-out code, TODOs or console.log.
- Effects and callbacks list their real dependencies. Cancel frames and listeners on unmount.
- No unrelated changes. No new dependency. List other bugs; do not fix them.
- Before editing a function, read it and all callers.
- After every task: npm test, npm run lint, npx vite build --configLoader native --outDir /tmp/dist-check --emptyOutDir. The owner allows lint and build here. Never install anything.
- Old tests may fail until Task 5. A build or lint error must be fixed at once.
- Size is never a reason to halt. If this batch is sent again, continue from disk and docs/mixer-repair.md.

## Task 1: diagnose (change no source)
Create docs/mixer-repair.md.
1. Build the browser setup. Reproduce symptoms 1 and 2.
2. For each, give the root cause with file, function and the old code it differs from.
3. List every user action in the reference code: add by click, drop, library; move; trim; edge crop; fade; double-click reset; Ctrl snap; box select; Shift/Ctrl select; group move; Alt duplicate; delete keys; undo; redo; range in/out; range loop; volume; mute; duck; loop; keyboard; wheel zoom; pan; scrub; export; autosave; reload; old mix; clip-editor push; video.
4. For each action record the old handler, the new handler or MISSING, and browser status. This table is the checklist for later tasks.

## Task 2: voice loads and every track is visible
1. Fix the cause of symptom 1. Test: open the Mixer after generating; switch Parts; leave and return; reload.
2. Rows share the available height, at least 44 px each. Header on one line: number, mute, volume, percent. If they cannot fit, only the lane area scrolls.
3. Measure every row's rectangle at both viewports: all visible, none overlapping each other or the library.
Halt if either still fails.

## Task 3: editing on all six tracks
1. Restore move (along and between tracks), trim, edge crop, fade, resets, snap, box and key selection, group move, duplicate, delete, undo, redo.
2. Shared gesture code goes in src/mixerGestures.js, with behaviour tests.
3. One drag is one undo step. A refused edit changes nothing and shows its reason.
4. Test each on tracks 1, 3 and 6, then update the checklist.

## Task 4: everything around the clips
1. Add by click, drop and library; files refused with exact reasons.
2. Track volume and mute in preview and export. Clip toolbar loop and duck. Crossfade visible and audible.
3. Autosave, reload, a version 1 fixture and its backup, clip-editor push, video lane, range, zoom, scrub.
4. Export a mix and compare its samples with expected gain, mute, duck and crossfade values.

## Task 5: honest tests and clean code
1. Sort failing tests: A checks something in the removed list (delete that assertion); B behaviour that moved (retarget, equally strict); C regression (fix the code). Unsure means C.
2. Never delete or rewrite a file that still has valid checks. Report A/B/C per file.
3. Finish with 0 failures and 0 new lint warnings. Explain every warning that existed and is now gone.
4. Sweep every removed name across src and tests. Report MixerPanel.jsx lines before and after.

## Task 6: final check and docs [ALWAYS]
1. Run the whole checklist again on the final build, not from memory.
2. Put the final PASS/FAIL/UNPROVEN table in docs/mixer-repair.md.
3. Update docs/handoff.md (max 80 lines), docs/codebase-map.md, the README Mixer text and src/shortcuts.js.
4. One PATCH bump, CHANGELOG line, backup counter +1, set the Status line.

## Report
First line: how many items PASS, FAIL, UNPROVEN. Then causes, test/lint/build results and screenshot names.
Give vship "Mixer: repair the six track lane" only with 0 test failures and 0 FAIL items. Otherwise write "vship: withheld". Then vdocs "Mixer repair record".
