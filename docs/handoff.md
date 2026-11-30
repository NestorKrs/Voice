# Voice handoff

Date: 2026-11-30 (end of day). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Feature detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md.

## Version and git
- package.json: 0.2.140-beta. First CHANGELOG entry is 0.2.140-beta (matches). Every version from 0.2.127 to 0.2.140 has its own entry; no gap (checked by script).
- CHANGELOG.md has exactly one `# Changelog` heading. README.md points to package.json for the version and describes shipped behavior, so both were left alone.
- Backup counter in docs/backup-log.md is 0 after the owner's v0.2.140-beta backup; the new row is dated 2026-11-30.
- Sandbox has no .git; on the P75 run `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (0.2.127 → 0.2.140, all shipped to CHANGELOG)
- 0.2.128 → 0.2.134: clip editor visual pass (Reader head subtitle, fixed-width slider pills, Selected: n/N row, drag row colours, shared editor Play/Stop width), inline Remove/Keep trash confirmation, blade right-click off, marker-drag selection clearing, fade handles split into in/out sub-lanes, fade realignment on restore, fade drag label fix, Selected row spacing.
- 0.2.135 → 0.2.139: new pure clipFadePlan, gain-node fade automation in the player, one throttled effect feeding fades and segments, 2-minute looping fade preview with a 60 s refresh, explicit ramp endpoints so a no-fade clip returns to gain 1. App.jsx and ClipEditor.jsx untouched by 0.2.136-0.2.139.
- 2.80a: read-only cache-recall diagnosis; no file changed, no version bump.
- 2.80b (0.2.140): new pure src/projectHistory.js with 16 tests and docs/projects-handoff.md (34 lines). Project id, title, records, upsert/eviction, touch/remove/normalize and local date format. App.jsx untouched; not wired until 2.80d.

## Verified
- npm test: 898 pass, 0 fail (2026-11-30, 0.2.140-beta), 6.41 s. Full raw run in the wrap-up report.
- node --check clean on src/projectHistory.js and tests/projectHistory.test.mjs (exit 0).
- Wiring proof: `grep -rn "projectHistory.js" src` exit 1; only tests/projectHistory.test.mjs imports the module. The app does not use it yet.
- Version range 0.2.127 → 0.2.140 checked heading by heading: no gap, no mismatch.
- NOT verified here: build, lint, browser rendering, audio, IndexedDB and live network. .jsx and .css cannot be compiled in the sandbox; the owner's vship build is the real check.

## Owner must test live (desktop Brave)
1. Clip row trash opens Remove/Keep; Esc, five seconds or an outside click cancels; Remove deletes the cut and undo still restores it.
2. Fade handles at a cut are both grabbable in their own lanes; a clip with no fades returns to gain 1 after a fade-out; the player schedules fades on play, seek, rate and loop.
3. Loop fade preview keeps repeating at the native wrap without falling silent after two minutes.
4. Settings font weight and leading use the player's pill-slider style without changing their values or when they commit.
5. The Selected: n/N row is separated from the icons above it; the dot lines up with the clip dots.
6. Nothing new to test for project history yet: it has no UI. After 2.80d, check a saved project's title and date, recall restoring text/provider/voice/chunkSize without clearing the audio cache, and eviction of the 16th-oldest project.

## Known bugs and gaps
- src/projectHistory.js is pure and unwired: no UI, no localStorage key, no recall flow until 2.80d. `chars` is raw text length while the id uses cleaned text; no rule said which.
- Clip text is approximate unless a cut lands on a pause (src/clipText.js linear fallback, marked estimated).
- Clip-row drag order is display-only (not saved, not used by playback or export).
- Fade edits are not undoable; fades and names are not saved with the markers. The whole-text editor is limited to 15 minutes of audio.
- src/timeMap.js and src/phoneView.js are dead code; older 0.1.x CHANGELOG formatting issues remain.
- The shortcuts panel is desktop only (the phone media block hides the button and the panel).

## Open decisions
- Reaction-time compensation and playhead offset values (owner tunes live).
- Whether #ff6f6f should become the app-wide --accent.
- Public access (each visitor needs an OpenRouter key) and request-cost warnings before the editor is announced.
- Touch equivalents, the single 768px breakpoint, CHANGELOG cleanup, deleting src/timeMap.js and src/phoneView.js, final app name, voice-list UI.
- Parked editor features: mixer, auto-suggest from pauses.

## Next steps in order
1. Owner: vship (lint, build, tests), commit, check `git status --short` on the P75. The backup is done and the counter is 0.
2. Commit docs/handoff.md and docs/projects-handoff.md explicitly: vship does not stage either.
3. Work through the live list above in Brave; report anything that looks off.
4. Wire project history into a UI (2.80d): save, list, recall without clearing the cache, eviction display.
5. Decide the open items, then the remaining phase-5/6 leftovers.

## Files not yet committed (check on the P75)
2026-11-30 (mtime listing): src/projectHistory.js, src/clipFadePlan.js, src/clipPlayer.js, tests/projectHistory.test.mjs, tests/clipPlayer.test.mjs, tests/clipFadePlan.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/clip-editor-handoff.md. Not staged by vship: docs/handoff.md (this file), docs/projects-handoff.md. Older pending files may still be uncommitted: src/App.jsx, src/App.css, src/ClipEditor.jsx, src/shortcuts.js, src/highlight.js, src/playerEngine.js, src/clipText.js, tests/clipEditorSource.test.mjs, index.html, public/, vite.config.js, AGENTS.md, docs/lessons.md, docs/codebase-map.md, docs/directives-handoff.md.
