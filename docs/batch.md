Batch ID: 20261222-2
Status: DONE 0.2.367-beta 2026-12-22

Fix the Models panel. Owner's live result on 0.2.366-beta: clicking in the model selector does nothing, and a read failed with "HTTP 400: Reference not found" while the button said "Fish Audio · Custom ID" and the HeyGen tab was open. Four tasks in order, each depends on the one before. Every decision is made below. Do not ask. Halt on the first failure.

Start from the files as they are now, including uncommitted work and any part of an earlier fix already applied: check before changing. Never make a real speech request; mock the speech route. Remove temporary files and folders afterwards.
Old behaviour of the removed Settings and top bar controls: read the before-copies in /root/outbox/review/20261222-1/before/. If missing, say so.

## Required behaviour (final)
1. Rows are disabled ONLY while audio is actually playing. Stopped, idle, paused and failed states are all clickable. Disabled rows look disabled and show "Stop playback to change the voice."
2. Tabs are always clickable. A tab only changes what is listed.
3. A click on a voice row saves provider and voice together, and the button label and "In use" mark update at once. Every request takes model and voice from that one saved pair.
4. A voice from one provider is never sent to another. Each tab offers exactly what the old Settings offered for that provider, including Random and Custom ID only where they existed.
5. "Custom ID..." opens a text box with a confirm button. Nothing is saved until a non-empty ID is confirmed. The label text is never stored or sent.
6. A stored pair that is already invalid (the label text as voice, or another provider's named voice) is replaced on load by that provider's default. A typed custom ID is kept.
7. Picking a voice clears the error and Retry state and discards loaded audio and pending work of the old voice. Narrate and Retry use the new one. The audio cache is not cleared.
8. The panel opens on the provider in use. Tab labels on one line each: Fish 2.1, Fish 3, HeyGen, Kokoro.

## Task 1: reproduce (read-only)
Create only docs/models-panel-diagnosis-2.md (max 80 lines). Run npm test once and record the baseline.
In the browser check, with mocked speech: open Models, click each tab, a named voice and Custom ID, in the states idle, playing, paused, and failed with a mocked 400. For each click record what changed: DOM, stored settings, outgoing request body (model and voice only).
If a click does nothing, find why (element on top, disabled, handler not passed, early return, state overwritten) and paste the proving code with file:line. Do the same for the wrong voice. List each cause as PROVEN or UNPROVEN, then "## Files to change".
If the browser check cannot run, paste the raw error, use component code and pure tests, and write "NOT VERIFIED IN BROWSER" as the first line of this file and of the final report.

## Task 2: fix
Change only the files listed in Task 1, plus tests. Meet all eight points. Fix proven causes at their source. Put the selection and validation logic in src/modelsModel.js.
Tests: one or more per point, each able to fail, with mocked HTTP. For every PROVEN cause, show the new test failing before the fix and passing after. Then node --check, npm test, App.jsx duplicate check, wiring proof.

## Task 3: prove it in the browser
Repeat every click and state from Task 1. Then: failed read with a mocked 400, pick another voice, press Narrate, paste the request's model and voice. Reload and confirm the choice is kept. Report a PASS or FAIL table for points 1 to 8. Any FAIL halts the batch and the report says BATCH HALTED. Without a browser, mark every row NOT RUN.

## Task 4: handoff [ALWAYS]
Update docs/refactor-handoff.md and docs/handoff.md (state, what was verified, owner live tests). PATCH bump, one CHANGELOG line, backup counter +1 (re-read it first).
READY TO COMMIT gives one git add line for docs/batch.md, docs/handoff.md, docs/refactor-handoff.md, docs/models-panel-diagnosis.md and docs/models-panel-diagnosis-2.md. Give no git commit command for code or version files.
The report ends with: vship "Models panel: clicks work and the right voice is sent"
