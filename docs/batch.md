Batch ID: 20261223-5
Status: HALTED at task 1 (stage 3 adapter removal too large to finish safely; docs and bookkeeping updated)

Finish the six-track Mixer: stages 2, 3, 4a and 4b of docs/mixer-lanes-plan.md. Five tasks, in order. Halt on the first failure; Task 5 still runs.

NO REVIEW: the owner turned review off for this batch. Skip the whole Review handoff section: no before-copies, packet, Review card or FIX card. This overrides the skill. Write "Review: skipped (owner)".

Read AGENTS.md, docs/handoff.md, docs/lessons.md, docs/mixer-lanes-plan.md and this whole file. Trust the code over the plan and report any difference. Do not ask.

RULES
- The app must work fully after every task. Never stop with a task half done. If a task is too big to finish safely, halt before editing it.
- Before each task, read in full every function you will change and every caller.
- Run the full npm test after each task. A failure halts the batch.
- .jsx cannot be compiled here. After each .jsx edit, grep every name you added or removed and confirm each one is declared, imported, passed and used.
- One source of truth: use the Stage 1 modules. Do not repeat their rules, limits or reason strings anywhere.
- No duplicated music and effect code. No unused state, props, imports, CSS or functions.
- MixerPanel.jsx must be shorter after each of Tasks 2 and 3, and no longer than now at the end of the batch. Put logic in .js modules.
- Never weaken or delete a test to pass. Retarget only what a task changes, and name it.
- Do not delete the old mixSfx* modules. Cleanup comes after the owner's live test.

SAVED MIXES (most important)
- Loading a version 1 mix never changes the stored record.
- Before the first save that would overwrite a version 1 record, keep an untouched copy of it. It must not show in the normal mix list, and nothing deletes it.
- If copying or migrating fails, do not write. Show the exact reason.
- Test these with a fake store.

## Task 1: engine and export take clips (plan stage 2)
Before changing anything, add a test that records today's renderMix output for music plus two effects with trim, fades, loop and duck. It must still pass afterwards without being edited, except for how the input is passed in.

## Task 2: state, session and save version 2 (plan stage 3)
Depends on: 1
Remove the temporary adapter. State, session, saving and loading change together.

## Task 3: six-track lane (plan stage 4a)
Depends on: 2
Placement rules are enforced here for every add, move, duplicate, trim and loop change. A refused edit changes nothing and shows its reason.

## Task 4: clip toolbar and crossfades (plan stage 4b)
Depends on: 3
Preview and export use the same crossfade function.

## Task 5: docs [ALWAYS]
Update docs/handoff.md (max 80 lines) and docs/codebase-map.md. In the handoff, write one numbered live test list, starting with old saved mixes, then playback against export, then editing. List every unfinished task.

Bookkeeping once: one PATCH bump, one CHANGELOG line per finished code task, backup counter +1, set the Status line.
End with the vship line "Mixer: six track lane for music and effects" and the vdocs line "Six track handoff and codebase map".
