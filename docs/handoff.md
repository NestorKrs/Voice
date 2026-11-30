# Voice handoff

Date: 2026-11-30 (end of day). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.147-beta. First CHANGELOG entry is 0.2.147-beta (matches). Every version from 0.2.140 to 0.2.147 has its own entry; no gap (checked by grep).
- CHANGELOG.md has exactly one `# Changelog` heading. README.md points to package.json for the version and describes shipped behavior, so both were left alone.
- Backup counter in docs/backup-log.md is 0 after the owner's v0.2.147-beta backup; the new row is dated 2026-11-30.
- Sandbox has no .git; on the P75 run `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (0.2.140 → 0.2.147, all shipped to CHANGELOG)
- 0.2.141 → 0.2.144: new pure src/projectStore.js (separate voice-projects IndexedDB store, commit-safe writes, cap, tests); Start Reading saves text fire-and-forget; cheap cache existence checks using IndexedDB `has`/`count`; Settings Projects card with lazy cached-audio counts, inline Recall, Forget and Forget all.
- 0.2.145 → 0.2.146: New project and Clear buttons save the current text before resetting; both show exact disabled reasons, six appended source tests. Clip names and per-clip fades save with markers, restore on open and trigger a debounced save; old entries still load.
- 2.81a (0.2.147): new pure src/editorScopes.js builds the editor's ready-leading-run, ready-chunk and whole-text options; Edit clips opens from the first ready chunk, the dropdown grows with generation, the loader joins the leading run and an open editor keeps its scope while chunks finish. Six pure tests and six source tests; ClipEditor.jsx untouched.

## Verified
- npm test: 960 pass, 0 fail (2026-11-30, 0.2.147-beta), 6.68 s. Full raw run in the wrap-up report.
- node --check clean on src/editorScopes.js, tests/editorScopes.test.mjs and tests/clipEditorGatingSource.test.mjs (exit 0).
- Version range 0.2.140 → 0.2.147 checked heading by heading: no gap, no mismatch.
- Wiring proof for 2.81a: definition and use of readyRun, editorScopeOptions, editorChunkLabel, chunkReady, editorScopes and noReadyReason shown in the task report; App.jsx duplicate check shows only the two known pre-existing false positives.
- NOT verified here: build, lint, browser rendering, audio, IndexedDB and live network. .jsx and .css cannot be compiled in the sandbox; the owner's vship build is the real check.

## Owner must test live (desktop Brave)
1. Paste a long text, press Start Reading: Edit clips enables as soon as chunk 1 has audio (zero ready chunks shows the exact reason); the dropdown shows chunk 1 then more entries, and Ready chunks 1 to n (joined) from two ready chunks on; Whole text (joined) appears when all are ready.
2. Open chunk 1 and cut while chunk 5 is still generating; generation continues in the status bar and the Requests counter keeps counting; the open editor does not flash or reload when a new chunk finishes.
3. Name two clips, set a fade, close and reopen the editor, reload the page and recall the project: names and fades are back; a project saved before 0.2.146 still opens.
4. Saved projects: title, date, characters, provider label and voice show in the Projects card; Recall restores text/provider/voice/chunkSize without clearing the audio cache; eviction of the 16th-oldest project.
5. Clip row trash opens tick/X; Esc, five seconds or an outside click cancels; Remove deletes the cut and undo restores it.
6. Fade handles at a cut are both grabbable in their sub-lanes; a clip with no fades returns to gain 1 after a fade-out; fade preview plays on play, seek, rate and loop and keeps repeating after two minutes.
7. Settings font weight and leading use the player's pill-slider style without changing their values or commit timing; the Selected: n/N row is separated and its dot lines up.

## Known bugs and gaps
- src/timeMap.js and src/phoneView.js are dead code; older 0.1.x CHANGELOG formatting issues remain.
- Clip text is approximate unless a cut lands on a pause (src/clipText.js linear fallback, marked estimated); clip-row drag order is display-only, not saved or used by playback or export.
- Fade edits are not undoable; deleting a clip drops its name with no name history. Cuts on a partial scope are saved for that scope only, not for the whole text.
- Whole-text editor is limited to 15 minutes of decoded audio; longer text must be edited one chunk at a time.
- The shortcuts panel is desktop only (the phone media block hides the button and the panel); arrow-key nudge is still not wired.
- None of the clip editor UI, fade gain, project UI, cache `has` path or the new partial-scope editor flow has been verified live in Brave.

## Open decisions
- Reaction-time compensation and playhead offset values (owner tunes live); whether #ff6f6f becomes the app-wide --accent.
- Public access (each visitor needs an OpenRouter key) and request-cost warnings before the editor is announced.
- Touch equivalents, the single 768px breakpoint, CHANGELOG cleanup, deleting src/timeMap.js and src/phoneView.js, final app name, voice-list UI.
- Parked editor features: mixer, auto-suggest from pauses, Space for the main player.

## Next steps in order
1. Owner: vship (lint, build, tests), commit, check `git status --short` on the P75. The backup is done and the counter is 0.
2. Commit docs/handoff.md, docs/clip-editor-handoff.md and docs/projects-handoff.md explicitly: vship does not stage docs.
3. Work through the live list above in Brave; report anything that looks off.
4. Decide the open items, then the remaining phase-5/6 leftovers.

## Files not yet committed (check on the P75)
2026-11-30 mtime listing: src/App.jsx, src/editorScopes.js, src/ClipEditor.jsx, src/clipMarkerStore.js, src/App.css, src/audioCache.js, src/projectStore.js, src/projectHistory.js, src/clipFadePlan.js, src/clipPlayer.js; tests/clipEditorGatingSource.test.mjs, tests/editorScopes.test.mjs, tests/clipEditorSource.test.mjs, tests/clipMarkerStore.test.mjs, tests/projectsUiSource.test.mjs, tests/projectsWiringSource.test.mjs, tests/audioCache.test.mjs, tests/projectStore.test.mjs, tests/projectHistory.test.mjs, tests/clipPlayer.test.mjs, tests/clipFadePlan.test.mjs; package.json, CHANGELOG.md, docs/backup-log.md. Not staged by vship: docs/handoff.md (this file), docs/clip-editor-handoff.md, docs/projects-handoff.md, docs/directives-handoff.md, docs/codebase-map.md, docs/lessons.md, docs/plan.md, docs/voice-skill.md, docs/plinth-reference.css, font/. Older pending: src/shortcuts.js, src/highlight.js, src/playerEngine.js, src/clipText.js, tests from 11-29, index.html, public/, vite.config.js, AGENTS.md.
