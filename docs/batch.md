Batch ID: 20261213-13
Status: DONE 0.2.307-beta 2026-12-14

Refactoring, part 4: move the Mixer fade drag out of MixerPanel.jsx, then a read-only dead-code audit. Four tasks in order. Dependencies: task 2 needs 1. Halt on the first failure. Every design decision is made below. Do not ask.
Read docs/refactor-handoff.md, docs/handoff.md and docs/mixer-trim-map.md first and trust the code where docs differ. Read package.json first; expected version 0.2.306-beta, if it differs say so and use the real one. One PATCH bump at the end if the code task finished. Line numbers are stale: find code with grep. .jsx cannot be compiled here and drag feel cannot be proven here: say so in the report. No new dependency. Zero speech requests.
Do not edit src/App.jsx, src/ClipEditor.jsx, src/mixDrag.js, src/mixSnap.js, src/mixTrim.js, src/mixEngine.js, src/playerEngine.js or any CSS. Task 2 alone may edit src/MixerPanel.jsx, src/mixerGestures.js and tests.

RULES
- Pure move only. No behaviour, look, speed or naming changes, no fixes, no tidy-ups. Report anything you notice instead, including quirks the move preserves.
- Only the music fade handle drag moves (fade in and fade out handles on the music block). Trim, music block drag, SFX drags, playhead, pan, zoom and double-click fade reset stay.
- Never call a variable unused without grepping all its reads.
- Retarget a source-text test by pointing it at the new file with the same assertions and strictness. Never weaken or delete one. Name every retargeted test in the report.

## Task 1: map the fade drag (read-only)
Create only docs/mixer-fade-map.md (max 80 lines). Change nothing else. Do not run tests. Follow the layout of docs/mixer-trim-map.md.
1. grep src/MixerPanel.jsx for FadeHandle, fadeDrag, fadePreview, fadeDragSnapshotRef, setPointerCapture. Paste the raw hits.
2. List every function that serves the music fade drag: exact declaration line, and whether it is a plain const, useCallback, useMemo or inside an effect.
3. For each, list every identifier it reads, writes or calls: name, kind, where it is declared.
4. Mark each ref or helper that other code also uses (the trim drag now in src/mixerGestures.js, the music block drag, the playback loop, the strip drawing, the fade strip JSX) and name that code.
5. List every test that names one of these functions or slices their bodies.
6. Compare with createTrimDrag in src/mixerGestures.js: which deps the fade drag shares with it, so the new factory can reuse the same dep names.
7. End with "## Move list": the functions whose whole body serves only the music fade drag. Report any fade branch inside a shared handler, and any early return that sits after setPointerCapture or stopPropagation.

## Task 2: extract the fade drag
Depends on: 1
Files: src/mixerGestures.js, src/MixerPanel.jsx, tests/mixerGestures.test.mjs, existing tests only where the move breaks them.
Halt if the Move list is empty, or if a listed function is used above the last declaration of a value it reads. Halt if more than 40 lines are added to src/MixerPanel.jsx or more than 170 to src/mixerGestures.js.
1. Before the first edit, copy every file you may change to /tmp, including the tests you may retarget, and paste ls -l of the copies. No copies, no edit.
2. Run npm test and record the baseline.
3. Add createFadeDrag(deps) to src/mixerGestures.js. No React import, no hooks, no module-level mutable state. Leave createPlayheadDrag and createTrimDrag unchanged.
4. Pass refs as ref objects, never .current. Pure imports (fadeDrag and anything else from a pure module) are imported in the new file. Anything declared in MixerPanel.jsx is passed in, never imported from it.
5. Call createFadeDrag in the component body on every render, below the last declaration it receives and above its first use.
6. Any useCallback, useMemo or effect wrapper stays in the component with its dependency list. Unmount cancellation stays. JSX stays unchanged.
7. Prove the bodies are identical: slice each old body from the /tmp copy and each new body from the new file and paste the diff; explain every changed line (expected: only deps. prefixes and ref-object access).
8. Tests with fake refs, events and spies, hand-computed expected values: fade in and fade out handles; growth direction of each (fade out grows when the pointer moves left, as the old code does); both clamps including the other fade's share of the clip length; a move with no drag active; a different pointer id; cancel resets the drag offset as the old code does; a zoomed view; stopPropagation and pointer capture still called; exactly one commit per release; a release without movement. Test only behaviour the old code has.
9. List every identifier the new code uses with its source. For every name removed from MixerPanel.jsx, paste a grep showing no dangling read.
10. node --check on changed .js and .mjs files, npm test, the MixerPanel.jsx duplicate-declaration check (expect no output), 6 context lines before and after each edit, and grep proof that createFadeDrag is defined, imported and called.

## Task 3: dead code and hygiene audit (read-only)
Only file created: docs/hygiene-audit.md (max 90 lines). Change nothing else. Run npm test once, unfiltered, and write the count under "## Baseline".
For each finding give file:line, the raw grep that proves it, severity P1/P2/P3, the smallest fix, and the test that would catch it. Write UNPROVEN where the code does not prove it.
A) Modules in src/ imported by no other src file: match the exact `from './x.js'` form, not the bare name. Mark which have tests only (expect timeMap, phoneView, clipTime, studioTabs, mixSfxRender-style leftovers) and whether the app is forbidden to import them by a test.
B) Exports never imported anywhere (src or tests): grep each export of the modules changed since 0.2.293 (mixerDraw, clipDraw, mixerGestures, progressStore, videoSizing, mixSfx, mixSfxPlan, mixRange, mixArrange).
C) Lint warnings: list the ones the owner last reported if docs/handoff.md names a count; otherwise UNPROVEN. Do not run lint.
D) Duplicate code blocks in src/App.jsx, src/MixerPanel.jsx and src/ClipEditor.jsx of 8 or more identical consecutive lines at 3 or more sites. Use a node script in /tmp, paste its raw output, delete it afterwards.
E) The 15 largest functions or components by line count in those three files with their start and end lines (script in /tmp, raw output).
F) Tests: any assertion that cannot fail (always-true conditions, `|| true`, placeholder tests) in tests changed in the last three batches.
G) CHANGELOG range check from 0.2.280 to the current version: every version has exactly one entry, newest first, one "# Changelog" heading at line 1.
H) Docs with a stale version line (docs/*.md that name a version older than package.json by more than 5 patches) and whether they are meant as history.
End with "## Proposal": the next three hygiene tasks in order, each one reason and at most two files, and one speed measurement task for the SFX canvas redraws (what to count, where, how the owner reads it).

## Task 4: update the handoffs [ALWAYS] (docs only)
Run this even if an earlier task halted, and record where it stopped.
1. docs/refactor-handoff.md (max 100 lines, edit in place): what moved where, MixerPanel.jsx and mixerGestures.js line counts before and after, the new test counts, E3 status (playhead, trim and fade done, music block drag left), the audit result in two lines with a pointer to docs/hygiene-audit.md, and the next step "owner live check, then music block drag as its own batch, then E4 last".
2. docs/handoff.md (max 80 lines, edit in place): version line, the Verified count from the real npm test, this batch's status per task (DONE, SKIPPED, HALTED or NOT RUN), pointers to docs/mixer-fade-map.md and docs/hygiene-audit.md, and the live list: drag the fade in handle and the fade out handle at full view and zoomed; the grow directions are unchanged; fades clamp to the clip length minus the other fade; one Undo restores one fade; double-click resets a fade; trim, music block drag and playhead drag unchanged; console open with no errors. Keep the carried-over live items from batches 20261213-11 and 20261213-12.
3. Prove the limits with wc -l.

Bookkeeping once at the end: one PATCH bump if task 2 finished (tasks 1, 3 and 4 add none); one CHANGELOG entry with one "- " line; backup counter +1 (re-read docs/backup-log.md first); set the Status line.
BACKUP DUE goes at the top of the report if the counter is 3 or more.
The report ends with the vship line "Refactor: Mixer fade drag moved into its own module" and the vdocs line for docs/batch.md, docs/handoff.md, docs/refactor-handoff.md, docs/mixer-fade-map.md and docs/hygiene-audit.md.
