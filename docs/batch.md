Batch ID: 20261213-14
Status: DONE

Refactoring, part 5: move the Mixer music block drag out of MixerPanel.jsx, then remove the duplicated catch block in App.jsx. Four tasks in order. Dependencies: task 2 needs 1. Halt on the first failure. Every design decision is made below. Do not ask.
Read docs/refactor-handoff.md, docs/handoff.md, docs/mixer-fade-map.md and docs/hygiene-audit.md first and trust the code where docs differ. Read package.json first; expected version 0.2.307-beta, if it differs say so and use the real one. One PATCH bump at the end if a code task finished. Line numbers are stale: find code with grep. .jsx cannot be compiled here and drag feel cannot be proven here: say so in the report. No new dependency. Zero speech requests.
Do not edit src/ClipEditor.jsx, src/mixDrag.js, src/mixSnap.js, src/mixTrim.js, src/mixEngine.js, src/playerEngine.js, src/progressStore.js or any CSS. Task 2 alone may edit src/MixerPanel.jsx and src/mixerGestures.js. Task 3 alone may edit src/App.jsx.

RULES
- One reason per task. Tasks 2 and 3 are pure moves of identical code: no behaviour, look, speed or naming changes, no fixes, no tidy-ups. Report anything you notice instead, including quirks the move preserves.
- Never call a variable unused without grepping all its reads.
- Retarget a source-text test by pointing it at the new file or name with the same assertions and strictness. Never weaken or delete one. Name every retargeted test in the report.

## Task 1: map the music block drag (read-only)
Create only docs/mixer-block-map.md (max 80 lines). Change nothing else. Do not run tests. Follow the layout of docs/mixer-fade-map.md.
1. grep src/MixerPanel.jsx for onMusicPointerDown, onMusicPointerMove, onMusicPointerUp, onMusicPointerCancel, kind: 'block', dragRef, setDragOffset, setPointerCapture. Paste the raw hits.
2. List every function that serves the music block drag (move the block to set the offset): exact declaration line, and whether it is a plain const, useCallback, useMemo or inside an effect.
3. For each, list every identifier it reads, writes or calls: name, kind, where it is declared.
4. Mark each ref or helper that other code also uses (trim drag and fade drag in src/mixerGestures.js, click-to-seek, lane pan, the wheel zoom, the playhead, the strip drawing, the double-click reset) and name that code.
5. The lane handlers may serve several gestures (block drag, click-to-seek, pan). For each shared handler paste which statements belong to which gesture and say whether the block-drag part can be moved without changing the order of any statement.
6. List every test that names one of these functions or slices their bodies.
7. Compare with createTrimDrag and createFadeDrag in src/mixerGestures.js: which deps are shared so the new factory reuses the same dep names.
8. End with "## Move list": the functions whose whole body serves only the music block drag, and "## Cannot move" for shared handlers that mix gestures, with the reason. Report any early return that sits after setPointerCapture or stopPropagation.

## Task 2: extract the music block drag
Depends on: 1
Files: src/mixerGestures.js, src/MixerPanel.jsx, tests/mixerGestures.test.mjs, existing tests only where the move breaks them.
Halt if the Move list is empty, if a listed function is used above the last declaration of a value it reads, or if moving it would change the order of statements inside a handler that Cannot move. Halt if more than 40 lines are added to src/MixerPanel.jsx or more than 170 to src/mixerGestures.js.
1. Before the first edit, copy every file you may change to /tmp, including the tests you may retarget, and paste ls -l of the copies. No copies, no edit.
2. Run npm test and record the baseline.
3. Add createBlockDrag(deps) to src/mixerGestures.js. No React import, no hooks, no module-level mutable state. Leave createPlayheadDrag, createTrimDrag and createFadeDrag unchanged.
4. Pass refs as ref objects, never .current. Pure imports are imported in the new file. Anything declared in MixerPanel.jsx is passed in, never imported from it.
5. Call createBlockDrag in the component body on every render, below the last declaration it receives and above its first use.
6. Any useCallback, useMemo or effect wrapper stays in the component with its dependency list. Unmount cancellation and the per-frame coalescing flush stay as they are. JSX stays unchanged.
7. Prove the bodies are identical: slice each old body from the /tmp copy and each new body from the new file and paste the diff; explain every changed line (expected: only deps. prefixes and ref-object access).
8. Tests with fake refs, events and spies, hand-computed expected values: pointer down starts a block drag; a move changes the offset by the pixel delta times seconds per pixel; the offset clamps at both ends (offsetBounds); Ctrl snap on and off; a zoomed view; a move with no drag active; a different pointer id; a drag that starts on a handle is ignored as the old code does; cancel resets the drag offset as the old code does; one frame flush for several moves; stopPropagation and pointer capture still called; exactly one commit per release; a release without movement does what the old code does (click-to-seek or nothing). Test only behaviour the old code has.
9. List every identifier the new code uses with its source. For every name removed from MixerPanel.jsx, paste a grep showing no dangling read.
10. node --check on changed .js and .mjs files, npm test, the MixerPanel.jsx duplicate-declaration check (expect no output), 6 context lines before and after each edit, and grep proof that createBlockDrag is defined, imported and called.

## Task 3: remove the duplicated catch block in App.jsx (cleanup only)
Files: src/App.jsx, existing tests only where the change breaks them.
Step 0: print the finding about the duplicated catch block from docs/hygiene-audit.md, then grep src/App.jsx for the block and paste all four copies raw with the statements right before and after each. Halt if the four copies differ by any statement, string or order, or if the helper would have to be declared below its first use. If the audit file does not name the block, find it by grepping for 8 identical consecutive lines at 4 sites and halt if the result is not unique.
1. Copy src/App.jsx and every test you may retarget to /tmp and paste ls -l. No copies, no edit.
2. Run npm test and record the baseline.
3. Add one helper as a component-level const (2-space indent) above its first use, named for what the block does. It contains exactly the copied statements. Replace each copy with one call. Neighbouring statements, order and strings stay unchanged.
4. Run the App.jsx duplicate check (expect only chunks and commit), print 6 context lines around each edit, and prove each touched handler's start and end line before and after.
5. Retarget only the source scans the change breaks, same assertions, and name each.
6. Add one source-scan test: the helper is defined once, called at every former site, and the old block no longer appears inline outside it.
7. node --check changed .js/.mjs files, npm test, grep proof of definition and every use.

## Task 4: update the handoffs [ALWAYS] (docs only)
Run this even if an earlier task halted, and record where it stopped.
1. docs/refactor-handoff.md (max 100 lines, edit in place): what moved where, MixerPanel.jsx and mixerGestures.js line counts before and after, App.jsx line count before and after, the new test counts, E3 status (all four Mixer drags done if task 2 finished, otherwise what is left), the Open audit leftover for the catch block closed or still open, and a short "Line gain per file" table with before, now and change for MixerPanel.jsx, ClipEditor.jsx and App.jsx (take the earlier numbers from this file's done list and the new ones with wc -l). Next step: "owner live check, then rebuild docs/codebase-map.md, then a speed measurement task, then E4 last".
2. docs/handoff.md (max 80 lines, edit in place): version line, the Verified count from the real npm test, this batch's status per task (DONE, SKIPPED, HALTED or NOT RUN), pointers to docs/mixer-block-map.md and docs/hygiene-audit.md, and the live list: drag the music block left and right at full view and zoomed; Ctrl snap to the lane ends; the offset readout shows while dragging; the block stops at both limits; one Undo restores one move; clicking the lane still seeks; trim, fade and playhead drags unchanged; the error paths the catch helper covers still show their message in the status bar (name each); console open with no errors. Keep the carried-over live items from batches 20261213-11, 12 and 13.
3. Prove the limits with wc -l.

Bookkeeping once at the end: one PATCH bump if task 2 or 3 finished (tasks 1 and 4 add none); one CHANGELOG entry with one "- " line per finished code task; backup counter +1 (re-read docs/backup-log.md first); set the Status line.
BACKUP DUE goes at the top of the report if the counter is 3 or more.
The report ends with the vship line "Refactor: Mixer block drag moved into its own module, shared catch helper in App" and the vdocs line for docs/batch.md, docs/handoff.md, docs/refactor-handoff.md and docs/mixer-block-map.md.
