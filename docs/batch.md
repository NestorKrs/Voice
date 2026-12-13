Batch ID: 20261213-10
Status: DONE 0.2.302-beta 2026-12-13

Refactoring, part 2: move the Mixer playhead drag out of MixerPanel.jsx. Three tasks in order. Halt on the first failure. Read docs/refactor-handoff.md and docs/refactor-plan.md first, and trust the code where they differ. Read package.json first; expected version 0.2.300-beta, if it differs say so and use the real one. One PATCH bump at the end if the code task finished. Line numbers are stale: find code with grep. .jsx cannot be compiled here, and drag feel cannot be proven here: say so in the report. No new dependency. Zero speech requests. Do not edit src/App.jsx, src/ClipEditor.jsx, src/mixerDraw.js, src/clipDraw.js, src/mixEngine.js or any CSS. Every design decision is made below. Do not ask.

RULES
- Pure move only. No behaviour, look, speed or naming changes, no fixes, no tidy-ups. Report anything you notice instead.
- Only the playhead drag moves. Trim, fade, music drag, SFX, pan, zoom and click-to-seek stay.
- Never call a variable unused without grepping all its reads.
- Retarget a source-text test by pointing it at the new file with the same assertions and strictness. Never weaken or delete one. Never shorten a slice so it could match a different block.

## Task 1: map the playhead drag (read-only)
Create only docs/mixer-playhead-map.md (max 80 lines). Change nothing else. Do not run tests.
1. grep src/MixerPanel.jsx for playhead, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, setPointerCapture, requestAnimationFrame. Paste the raw hits.
2. List every function that serves the playhead drag: exact declaration line, and whether it is a plain const, useCallback, useMemo or inside an effect.
3. For each function list every identifier it reads, writes or calls, one per line: name, kind (state value, setter, ref, prop, local helper, import, module constant), where it is declared.
4. Mark each ref or helper that other code also uses, and name that code.
5. List every test that names one of these functions or slices their bodies.
6. End with "## Move list": the functions whose whole body serves only the playhead drag. A playhead branch inside a shared handler is not on the list; report it.

## Task 2: extract the playhead drag
Depends on: 1
Files: src/mixerGestures.js (new), src/MixerPanel.jsx, tests/mixerGestures.test.mjs (new), existing tests only where the move breaks them.
Halt if the Move list is empty, or if any listed function is used above the last declaration of a value it reads (for example in an effect dependency list). Halt if more than 40 lines are added to src/MixerPanel.jsx or more than 150 to src/mixerGestures.js.
1. Run npm test and record failures as the baseline. Save before-copies in /tmp of MixerPanel.jsx and every test you may retarget.
2. In src/mixerGestures.js export createPlayheadDrag(deps), returning the moved handlers. No React import, no hooks, no module-level mutable state.
3. Pass refs as ref objects, never .current. Pass state values, setters and helpers by name. Pure imports are imported in the new file, not passed.
4. Call createPlayheadDrag in the component body on every render, so the handlers see the same values as before. Place the call below the last declaration it receives and above its first use. A value read before its declaration crashes the whole app.
5. If a handler is wrapped in useCallback or useMemo, or is attached by an effect, the wrapper and its dependency list stay in the component and only the body moves. Effects and unmount cancellation stay.
6. Paint helpers shared with the playback loop stay in the component and are passed in. JSX stays unchanged; destructure the same handler names.
7. Paste a diff of old bodies against new bodies and explain every changed line.
8. Tests with fake refs, events and spies: pointer down, move, up and cancel; a move with no drag active; a different pointer id; both ends of the clamp; a full view and a zoomed view. Compute expected values by hand. Test only behaviour the old code has.
9. In the report, list every identifier used in src/mixerGestures.js with its source. For every name you removed from MixerPanel.jsx, paste a grep showing no dangling read.
10. node --check on changed .js and .mjs files, npm test, the MixerPanel.jsx duplicate-declaration check, 6 context lines before and after each edit, and grep proof that createPlayheadDrag is defined, imported and called.

## Task 3: handoffs [ALWAYS] (docs only)
1. docs/refactor-handoff.md (max 100 lines): what moved where, MixerPanel.jsx line count before and after, new source-test counts, E3 marked PARTLY DONE (playhead drag only), next step "owner live check, then trim drag as its own batch".
2. docs/handoff.md (max 80 lines): this batch's status and the live list: drag the playhead at full view and zoomed; drag while playing and while paused; drag past both ends; release outside the window; timer and playhead stay together; click-to-seek, music drag, trim, fade and wheel zoom unchanged; console open with no errors.

Bookkeeping once: one PATCH bump, CHANGELOG line, backup counter +1, set the Status line.
End with the vship line "Refactor: Mixer playhead drag moved into its own module".
