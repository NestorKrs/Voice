Batch ID: 20261213-9
Status: DONE 0.2.300-beta 2026-12-13

Refactoring, part 1: move canvas drawing out of the two big components. Four tasks in order. Read docs/refactor-handoff.md and docs/refactor-plan.md first, and trust the code where they differ. Do not ask.

RULES
- Pure moves only. No behaviour, look, speed or naming changes, no fixes and no tidy-ups. Report anything you notice instead.
- A moved module receives everything as parameters or imports: no React, no refs, no hidden globals beyond the canvas context. List each identifier in the new module and where it comes from.
- Keep the drawing statements identical. Paste a diff of old body against new body and explain every changed line.
- Effects, their dependency lists and the JSX stay in the components.
- Save review before-copies before the first edit, including every test you will retarget.
- Never call a variable unused without grepping all its reads.
- Retarget a source-text test by pointing it at the new file with the same assertions. Never weaken or delete one.

## Task 1: Mixer drawing
Files: src/mixerDraw.js (new), src/MixerPanel.jsx, tests.
Move the voice, music, ruler and SFX canvas drawing into named pure functions. Behaviour tests with a recording fake canvas context, covering empty data, a normal view and a zoomed view.

## Task 2: clip editor drawing (Depends on: 1)
Files: src/clipDraw.js (new), src/ClipEditor.jsx, tests.
Move the waveform canvas drawing into pure functions, same rules and test style, including cuts, fades and the empty state.

## Task 3: make the handoff rule permanent (docs only)
Add one line to AGENTS.md: every task that moves, splits or speeds up code must update docs/refactor-handoff.md before its report.

## Task 4: handoffs [ALWAYS] (docs only)
Update docs/refactor-handoff.md (max 100 lines): what moved where, line counts of MixerPanel.jsx and ClipEditor.jsx before and after, new source-test counts, what is left, the exact next step. Update docs/handoff.md (max 80 lines). Live list: Mixer waveforms, ruler and SFX blocks at full and zoomed view; clip editor waveform, cut lines, fade ramps and handles, Zoom out button.

Bookkeeping once: one PATCH bump, CHANGELOG lines, backup counter +1, set the Status line.
End with the vship line "Refactor: canvas drawing moved into pure modules".
