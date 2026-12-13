Batch ID: 20261213-11
Status: DONE 0.2.305-beta 2026-12-13

Refactoring, part 3: move the Mixer music trim drag out of MixerPanel.jsx. Three tasks in order. Halt on the first failure. Read docs/refactor-handoff.md and docs/mixer-playhead-map.md first, and trust the code where docs differ. Read package.json first; expected version 0.2.302-beta, if it differs say so and use the real one. One PATCH bump at the end if the code task finished. Line numbers are stale: find code with grep. .jsx cannot be compiled here, and drag feel cannot be proven here: say so in the report. No new dependency. Zero speech requests. Do not edit src/App.jsx, src/ClipEditor.jsx, src/mixDrag.js, src/mixSnap.js, src/mixTrim.js, src/mixEngine.js or any CSS. Every design decision is made below. Do not ask.

RULES
- Pure move only. No behaviour, look, speed or naming changes, no fixes, no tidy-ups. Report anything you notice instead.
- Only the music trim handle drag moves. Fade, music block drag, SFX trim, playhead, pan, zoom and double-click reset stay.
- Never call a variable unused without grepping all its reads.
- Retarget a source-text test by pointing it at the new file with the same assertions and strictness. Never weaken or delete one.

## Task 1: map the trim drag (read-only)
Create only docs/mixer-trim-map.md (max 80 lines). Change nothing else. Do not run tests.
1. grep src/MixerPanel.jsx for TrimHandle, trimDrag, trimPreview, getMusicLanePxPerSec, setPointerCapture. Paste the raw hits.
2. List every function that serves the music trim drag: exact declaration line, and whether it is a plain const, useCallback, useMemo or inside an effect.
3. For each, list every identifier it reads, writes or calls: name, kind, where it is declared.
4. Mark each ref or helper that other code also uses, and name that code.
5. List every test that names one of these functions or slices their bodies.
6. End with "## Move list": the functions whose whole body serves only the music trim drag. Report any trim branch inside a shared handler.

## Task 2: extract the trim drag
Depends on: 1
Files: src/mixerGestures.js, src/MixerPanel.jsx, tests/mixerGestures.test.mjs, existing tests only where the move breaks them.
Halt if the Move list is empty, or if a listed function is used above the last declaration of a value it reads. Halt if more than 40 lines are added to src/MixerPanel.jsx or more than 170 to src/mixerGestures.js.
1. Before the first edit, copy every file you may change to /tmp, including the tests you may retarget, and paste ls -l of the copies. No copies, no edit.
2. Run npm test and record the baseline.
3. Add createTrimDrag(deps) to src/mixerGestures.js. No React import, no hooks, no module-level mutable state. Leave createPlayheadDrag unchanged.
4. Pass refs as ref objects, never .current. Pure imports are imported in the new file. Anything declared in MixerPanel.jsx is passed in, never imported from it.
5. Call createTrimDrag in the component body on every render, below the last declaration it receives and above its first use.
6. Any useCallback, useMemo or effect wrapper stays in the component with its dependency list. Unmount cancellation stays. JSX stays unchanged.
7. Paste a diff of the old bodies (from the /tmp copy) against the new ones and explain every changed line.
8. Tests with fake refs, events and spies: left and right handle; both clamps including the minimum length; Ctrl snap on and off; a move with no drag active; a different pointer id; cancel; a zoomed view; stopPropagation and pointer capture still called; exactly one commit per release. Compute expected values by hand. Test only behaviour the old code has.
9. List every identifier the new code uses with its source. For every name removed from MixerPanel.jsx, paste a grep showing no dangling read.
10. node --check on changed .js and .mjs files, npm test, the MixerPanel.jsx duplicate-declaration check, 6 context lines before and after each edit, and grep proof that createTrimDrag is defined, imported and called.

## Task 3: update the handoffs [ALWAYS] (docs only)
Run this even if an earlier task halted, and record where it stopped.
1. docs/refactor-handoff.md (max 100 lines): what moved where, MixerPanel.jsx and mixerGestures.js line counts before and after, new source-test counts, E3 status (playhead and trim done, fade and music drag left), next step "owner live check, then fade drag as its own batch".
2. docs/handoff.md (max 80 lines): this batch's status and the live list: trim from both ends at full view and zoomed; Ctrl snap; trim to the shortest length; one Undo restores one trim; fade handles, music drag and playhead drag unchanged; console open with no errors.

Bookkeeping once: one PATCH bump, CHANGELOG line, backup counter +1, set the Status line.
End with the vship line "Refactor: Mixer trim drag moved into its own module", and also give the vdocs line for the changed docs.
