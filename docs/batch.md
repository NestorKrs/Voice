Batch ID: 20261223-2
Status: DONE 0.2.371-beta 2026-12-23

Plan only: merge the Mixer's sound-effect and music lanes into six horizontal tracks. Three tasks, in order. Halt on the first failure; Task 3 still runs.

Read AGENTS.md, docs/handoff.md, docs/refactor-handoff.md and this whole file first. Trust the code over any doc. Do not ask.

GOAL
- Six tracks. Any audio file can go on any track.
- Sound effects and music follow the same rules and can be selected and adjusted together.
- Voice and video audio keep their own lanes.

RULES
- Change no code, test, CSS or config file. Create only the docs named below.
- Every statement about current behaviour names the file and function that proves it. If you cannot find the proof, write UNPROVEN.
- Read each function you describe in full, including its callers. A grep hit alone is not enough.
- Do not invent modules or functions and present them as existing. Mark every proposed name NEW.
- No version bump, CHANGELOG line or counter change.

## Task 1: inventory of the two lanes today
File: docs/mixer-lanes-inventory.md (new, max 100 lines).
1. One table comparing sound effects and music: data shape, adding files, trim, fades, loop, ducking, volume, overlaps and rows, size and length limits (with values), snap, box select, multi-edit, keyboard keys, undo/redo, preview, export, saved mixes.
2. List the state, refs, effects and handlers in MixerPanel.jsx that belong to each lane.
3. List the pure modules involved and who imports them.
4. List the source-text tests that pin lane code.
5. Give the real wc -l of MixerPanel.jsx and every file listed.

## Task 2: design and stages
Depends on: 1
File: docs/mixer-lanes-plan.md (new, max 100 lines).
1. New data model: one kind of item with a track number from 0 to 5. No separate music path at the end.
2. How every existing saved mix and session loads without losing or moving audio. State where today's music and effects land.
3. How preview and export use the same plan, so they sound identical.
4. Module layout: what moves out of MixerPanel.jsx, into which NEW modules, and what each one owns. New logic is pure .js with behaviour tests.
5. Stages, each small enough for one batch task. For each: files touched, what is deleted, tests, expected line change, and a live check. The app must work fully after every stage.
6. Code quality gate for every stage: one source of truth per rule; no duplicated music and effect code left behind; no unused state, props, imports, CSS or exports; no move mixed with a behaviour change; MixerPanel.jsx does not grow.
7. Risks, especially data loss in saved mixes, preview and export differences, and playback speed with many clips.
8. Open questions for the owner, each with options and your recommendation. At least: ducking per clip or per track; looping; overlaps on one track; track mute, solo and volume; limits; what "adjust together" does when the selected values differ. Do not decide these yourself. Mark the stages that depend on each answer.

## Task 3: handoff [ALWAYS]
File: docs/handoff.md (max 80 lines).
1. Record this batch's status, the two new docs and the open questions waiting for the owner.
2. Keep the existing live checks and known bugs that are still open.

Set the Status line. Write Patch: NOT RUN. No review card (docs only).
End with: vship nothing to ship, and vdocs "Mixer six track lane inventory and plan".
