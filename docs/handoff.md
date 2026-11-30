# Voice handoff

Date: 2026-11-30 (end of day). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.151-beta, first CHANGELOG entry 0.2.151-beta (matches). Old handoff named 0.2.147-beta; 0.2.148, 0.2.149, 0.2.150 and 0.2.151 each have their own entry, and 0.2.140 to 0.2.147 was checked earlier: no gap, no mismatch.
- CHANGELOG.md has one `# Changelog`. README.md points to package.json for the version and describes shipped behavior, so both were left alone.
- Backup counter: 0 after the owner's v0.2.151-beta backup; the new row is dated 2026-11-30.
- Sandbox has no .git; on the P75 check `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (0.2.141 → 0.2.151, all in CHANGELOG)
- 0.2.141 → 0.2.144: pure src/projectStore.js (separate voice-projects IndexedDB store, commit-safe writes, cap, tests); Start Reading saves text fire-and-forget; cheap cache checks via IndexedDB `has`/`count`; Settings Projects card with cached-audio counts, Recall, Forget and Forget all.
- 0.2.145 → 0.2.146: New project and Clear save current text before resetting, with exact disabled reasons; clip names and fades save with markers, restore on open and trigger a debounced save; old entries still load.
- 2.81a (0.2.147): pure src/editorScopes.js builds the editor's ready-leading-run, ready-chunk and whole-text options; Edit clips opens from the first ready chunk, the dropdown grows, the loader joins the leading run and an open editor keeps its scope while chunks finish.
- 2.82a (0.2.148): the Reader note Resume button and CANCELLED panel are hidden only while the editor is open; note text, paused/cap/error messages and handleResume are unchanged.
- 2.82c (0.2.149): the Text panel follows the editor's chunk scope; onClipView carries the real chunk index, the chunk's spoken text shows even with no cuts or an idle clip player, and a scope switch clears the stale range. Normal reading highlight untouched.
- 2.82d (0.2.150): Select all is a real Settings-style switch beside Selected n/N with a label in front and a 20px gap above the clip list.
- 2.82e (0.2.151): the clip editor chunk dropdown text uses var(--muted), the same gray as disabled buttons, instead of near-white.

## Verified
- npm test: 963 pass, 0 fail (2026-11-30, 0.2.151-beta), 6.80 s. Full raw run in the wrap-up report.
- node --check clean on the changed test modules in this session; .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- Version range checked from the old handoff's 0.2.147-beta to package.json: 0.148 to 0.151 each have their own heading; no gap or mismatch.
- Wiring proofs for each task were pasted in the task reports; App.jsx duplicate check shows only the two known pre-existing false positives (`const chunks`, `const commit`).
- NOT verified here: build, lint, browser rendering, audio, IndexedDB and live network.

## Owner must test live (desktop Brave)
1. Paste a long text, press Start Reading: Edit clips enables as soon as chunk 1 has audio; the dropdown grows with generation, Ready chunks 1 to n appears from two ready chunks and Whole text appears when all are ready.
2. Open chunk 1 and cut while chunk 5 is still generating: generation continues in the status bar and the Requests counter keeps counting; the open editor does not flash or reload when a chunk finishes.
3. Open chunk 1, then switch to 2, 3 and 4 in the dropdown: the Text panel shows each chunk's own text immediately, with no cuts and with the clip player idle; with a cut and the clip playing or paused the highlight lands inside that chunk's text. Whole-text and Ready-chunks scopes and normal reading highlight still work.
4. Open the editor while generation is paused or capped: no Resume button and no CANCELLED panel, but the message still shows; close the editor: Resume is back and works; error text still shows in the editor.
5. Select all toggles every clip and back, sits just after Selected n/N with its label in front, matches the Settings switch look, and the row has the larger gap; the chunk dropdown text is faded gray and still opens and selects.
6. Name two clips, set a fade, close and reopen, reload and recall the project: names and fades return; a project saved before 0.2.146 still opens.
7. Projects card shows title, date, characters, provider and voice; Recall restores without clearing the audio cache; the 16th-oldest project is evicted.
8. Clip row trash opens tick/X with Esc, five-second and outside-click cancel; fade handles are both grabbable, a clip with no fades returns to gain 1, and fade preview keeps repeating after two minutes.

## Known bugs and gaps
- src/timeMap.js and src/phoneView.js are dead code; older 0.1.x CHANGELOG formatting issues remain.
- Clip text is approximate unless a cut lands on a pause (src/clipText.js linear fallback, marked estimated); clip-row drag order is display-only, not saved or used by playback/export.
- Fade edits are not undoable; deleting a clip drops its name with no name history; cuts on a partial scope are saved for that scope only.
- Whole-text editor is limited to 15 minutes of decoded audio; a clip spanning two chunks highlights its start chunk only.
- The shortcuts panel is desktop only; arrow-key nudge is still not wired.
- None of the clip editor UI, fade gain, project UI, cache `has` path, scoped highlight or resume-button gating has been verified live in Brave.

## Open decisions
- Reaction-time compensation and playhead offset values (owner tunes live); whether #ff6f6f becomes the app-wide --accent.
- Public access (each visitor needs an OpenRouter key) and request-cost warnings before the editor is announced.
- Touch equivalents, the single 768px breakpoint, CHANGELOG cleanup, deleting dead modules, final app name, voice-list UI.
- Parked editor features: mixer, auto-suggest from pauses, Space for the main player.

## Next steps in order
1. Owner: vship (lint, build, tests), commit, check `git status --short` on the P75. The backup is done and the counter is 0.
2. Commit docs/handoff.md, docs/clip-editor-handoff.md and docs/projects-handoff.md explicitly: vship does not stage docs.
3. Work through the live list above in Brave; report anything that looks off.
4. Decide the open items, then the remaining phase-5/6 leftovers.

## Files not yet committed (check on the P75)
2026-11-30 mtime listing: src/App.jsx, src/App.css, src/ClipEditor.jsx, src/editorScopes.js, src/clipMarkerStore.js, src/audioCache.js, src/projectStore.js, src/projectHistory.js, src/clipFadePlan.js, src/clipPlayer.js; tests/clipEditorSource.test.mjs, tests/clipEditorGatingSource.test.mjs, tests/editorScopes.test.mjs, tests/clipMarkerStore.test.mjs, tests/projectsUiSource.test.mjs, tests/projectsWiringSource.test.mjs, tests/audioCache.test.mjs, tests/projectStore.test.mjs, tests/projectHistory.test.mjs, tests/clipPlayer.test.mjs, tests/clipFadePlan.test.mjs; package.json, CHANGELOG.md, docs/backup-log.md. Not staged by vship: docs/handoff.md (this file), docs/clip-editor-handoff.md, docs/projects-handoff.md, docs/directives-handoff.md, docs/codebase-map.md, docs/lessons.md, docs/plan.md, docs/voice-skill.md, docs/plinth-reference.css, font/. Older pending: src/shortcuts.js, src/highlight.js, src/playerEngine.js, src/clipText.js, tests from 11-29, index.html, public/, vite.config.js, AGENTS.md.
