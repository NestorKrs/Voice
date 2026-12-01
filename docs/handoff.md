# Voice handoff

Date: 2026-12-01 (end of day). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.158-beta, first CHANGELOG entry 0.2.158-beta (matches). Old handoff named 0.2.151-beta; 0.2.152 to 0.2.158 each have their own entry: no gap, no mismatch.
- CHANGELOG.md has one `# Changelog`. README.md points to package.json for the version and describes shipped behavior, so both were left alone.
- Backup counter: 0 after the owner's v0.2.158-beta backup; the new row is dated 2026-12-01.
- Sandbox has no .git; on the P75 check `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (0.2.152 → 0.2.158, all in CHANGELOG)
- 0.2.152: Projects card Recall and Forget are one press (Recall saves the current text first), the duplicate Text panel button is gone, the fullscreen Play button no longer slides, and card buttons use the drawer states.
- 0.2.153: fullscreen Play is a sibling of the exit button; the Cache section is merged into the Projects card footer (50/50 Forget all / Clear cache); Left/Right seek 5 s (Shift 10 s) via the new pure src/seekNudge.js.
- 0.2.154: cancelling the save dialog no longer hides the editor body; changing or adding a break then Start Reading reuses the cached raw audio (zero requests); handleStart resets the player and pause state when the chunk texts changed.
- 0.2.155: the delivery tag list is replaced with HeyGen's official 58 tags (five categories); RETEST_TAGS emptied.
- 0.2.156: the / insert menu no longer opens on a break tag's "/" or a slash inside a word or URL (slashContext returns null), so Enter starts a new line; a validated insert replaces only [slashIndex, caret].
- 0.2.157: Edit clips moved out of the Download card into its own full-width row above the card; the card keeps the label Download and holds only All chunks and All joined.
- 0.2.158: Edit clips now has its own card labelled Editor below the Download card, hidden while the clip editor is open; its hover matches the Start Reading button.

## Verified
- npm test: 989 pass, 0 fail (2026-12-01, 0.2.158-beta), ~7.1 s. Full raw run in the wrap-up report.
- node --check clean on the changed test modules this session; .jsx and .css cannot be compiled here, so the owner's vship build is the real check.
- Version range checked from the old handoff's 0.2.151-beta to package.json: 0.2.152 to 0.2.158 each have their own heading; no gap or mismatch.
- Wiring proofs were pasted in the task reports; the App.jsx duplicate check shows only the two known pre-existing false positives (`const chunks`, `const commit`).
- NOT verified here: build, lint, browser rendering, audio, IndexedDB and live network.

## Owner must test live (desktop Brave)
1. Paste a long text and press Start Reading: Edit clips enables as soon as chunk 1 has audio; the dropdown grows with generation.
2. Reader footer: the Editor card sits below the Download card, labelled Editor; Edit clips is enabled/disabled exactly as before with the same tooltip; its hover matches Start Reading; the Editor card is hidden while the clip editor is open; the Download card holds All chunks and All joined 50/50.
3. Type / on an empty line: the menu opens, /slow filters, /break 1.2 offers its preset, Esc closes; paste a break-tag sentence and press Enter: a new line starts and no menu opens; "and/or" and "1/2" open no menu.
4. Open the editor while generation is paused or capped: no Resume button and no CANCELLED panel, but the message still shows; close it: Resume is back.
5. Select all toggles every clip and back; the chunk dropdown text is faded gray; name two clips, set a fade, close and reopen, reload and recall: names and fades return.
6. Projects card: Recall restores without clearing the audio cache; the 16th-oldest project is evicted; the clip trash opens tick/X with Esc, five-second and outside-click cancel.

## Known bugs and gaps
- src/timeMap.js and src/phoneView.js are dead code; older 0.1.x CHANGELOG formatting issues remain.
- Clip text is approximate unless a cut lands on a pause (src/clipText.js linear fallback, marked estimated); clip-row drag order is display-only, not saved or used by playback/export.
- Fade edits are not undoable; deleting a clip drops its name with no name history; cuts on a partial scope are saved for that scope only.
- The whole-text editor is limited to 15 minutes of decoded audio; a clip spanning two chunks highlights its start chunk only.
- The shortcuts panel is desktop only; arrow-key nudge is still not wired.
- None of the clip editor UI, fade gain, project UI, cache `has` path, scoped highlight, resume gating or the new Editor card has been verified live in Brave.

## Open decisions
- Reaction-time compensation and playhead offset values (owner tunes live); whether #ff6f6f becomes the app-wide --accent.
- Public access (each visitor needs an OpenRouter key) and request-cost warnings before the editor is announced.
- Touch equivalents, the single 768px breakpoint, CHANGELOG cleanup, deleting dead modules, final app name, voice-list UI.
- Parked editor features: mixer, auto-suggest from pauses, Space for the main player.

## Next steps in order
1. Owner: vship (lint, build, tests), commit, check `git status --short` on the P75. The backup is done and the counter is 0.
2. Commit docs/handoff.md, docs/clip-editor-handoff.md, docs/directives-handoff.md and docs/projects-handoff.md explicitly: vship does not stage docs.
3. Work through the live list above in Brave; report anything that looks off.
4. Decide the open items, then the remaining phase-5/6 leftovers.

## Files not yet committed (check on the P75)
2026-12-01 mtime listing: src/App.jsx, src/App.css, src/slashMenu.js, src/deliveryTags.js; tests/clipEditorGatingSource.test.mjs, tests/slashMenu.test.mjs, tests/deliveryTags.test.mjs; package.json, CHANGELOG.md, docs/backup-log.md. Not staged by vship: docs/handoff.md (this file), docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/codebase-map.md, docs/lessons.md, docs/plan.md, docs/voice-skill.md, docs/plinth-reference.css, font/. Older pending from 11-30: src/ClipEditor.jsx, src/scheduler.js, src/shortcuts.js, src/seekNudge.js, src/editorScopes.js, src/clipMarkerStore.js, src/audioCache.js, src/projectStore.js, src/projectHistory.js, src/clipFadePlan.js, src/clipPlayer.js and their tests, index.html, public/, vite.config.js, AGENTS.md.