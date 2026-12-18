# Handoff
Date: 2026-12-18. Version: 0.2.340-beta. Backup counter: 4 in docs/backup-log.md. This file is current.

## What was done
0.2.337-beta (2026-12-18): Visual redesign pass 1, CSS only (no .jsx or .js in src touched). Six tasks: 1 style inventory (docs/ui-inventory.md), 2 two literals to var(--danger)/var(--accent-text) with the :root block unchanged, 3 palette/radius/elevation/type tokens plus the Instrument Sans face and the mono list, 4 matte surfaces and controls, 5 motion tokens/transitions/pop-in/reduced-motion, 6 this handoff and docs/ui-redesign-plan.md. All six DONE; 2384 pass, 0 fail.
0.2.338-beta (2026-12-18, review FIX t_2a27bbb6): .fullscreen-exit given transition none and animation none, matching .fullscreen-play, after measurement showed it had inherited the redesign's global button transition; version bump, one CHANGELOG line and counter 2 with it. 2384 pass, 0 fail.
20261218-2 (0.2.339-beta): chunk strip batch. Task 1 DONE: docs/chunk-strip-diagnosis.md (read-only, 40 lines, answers a-k, Risks and Proposal). Task 2 DONE: src/chunkStrip.js (35 lines) and tests/chunkStrip.test.mjs (96 lines; MAX_SEGMENTS 60, groupSize ceil(count/60), buildStrip priority failed > playing > generating > queued > partial > played > ready). Task 3 DONE: src/ChunkStrip.jsx (42 lines), App.css strip states with literal fallbacks, 20px/2px/3px, 28px phone, four hide-list extensions, tests/chunkStripSource.test.mjs (77 lines). Task 4 DONE: App.jsx wiring (stripSel, buildStrip, selected/failed detail, Play/Download/Retry with the old disabled/title rules, reset clears) and tests/chunkStripWiringSource.test.mjs (45 lines). Task 5 DONE: Reader chain no longer renders ChunkList; row-only wrappers/ref entries and handleCancel removed; refactorMoves/chunkRowSource/progressStore assertions retargeted; ChunkList.jsx/chunkRow.jsx remain dead modules with their tests. Task 6 DONE: this handoff and docs/ui-redesign-plan.md. 2400 pass, 0 fail.
20261218-3 (0.2.340-beta): write view rewrite. Task 1 DONE: the primary button reads "Narrate" in scheduler.js, ProjectsCard.jsx, PlayerBar.jsx and TextIconRow.jsx, plus the copy tests. Task 2 DONE: src/chunkStrip.js labelMode/labelFor, src/ChunkStrip.jsx (presentational labelled strip), tests/chunkStrip.test.mjs additions. Task 3 DONE: src/DownloadMenu.jsx, the chip palette, chunk-failure and download-menu rules in App.css, tests/downloadMenuSource.test.mjs, and the retargeted chunkStripSource/chunkStripWiringSource/chunkRowSource/mixerLayoutSource/mixerVideoDockSource/refactorMoves/clipEditorSource/clipEditorGatingSource/headerSwitchFrontPageSource/auditLeftoversSource tests. Task 4 DONE: stats moved into the Text head, one Download menu in the footer (Current part / All parts / All joined), ChunkFailure above it, the Reader download card removed, the Tag library opened as the Reader drawer, the note strip moved above ChunkFailure. Task 5 DONE: the reader-idle class and its App.css rules, the Tag button moved into the Text head (text-head-tags, margin-left auto), topbar-voice added, the note strip in the footer, tests/readerIdleSource.test.mjs (7 tests). Task 6 DONE: this handoff and docs/ui-redesign-plan.md. 2414 pass, 0 fail.

## Verified here
- Full npm test after bookkeeping (raw summary):
```
ℹ tests 2414
ℹ suites 10
ℹ pass 2414
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 19428.720367
```
- Build: npx vite build --outDir /tmp/dist-check --emptyOutDir exit 0 (pre-existing 500 kB chunk-size warning; no error).
- Wiring proof: reader-idle appears once in App.jsx, its grid rule once and its hide rule once plus the phone hide in App.css; topbar-voice once; text-head-tags once; the library button is the only one and sits after the Text head; panelWidths.js and panelLayout.js contain no reader-idle; the duplicate check prints only the pre-existing `const chunks`.
- CSS: the first 768px block's sha256 equals the before-copy; the new chip/menu/failure rules and the hide extensions are in App.css.
- The diagnosis's task-5 proposal still lists the six wrappers; the strip uses handleRetry/handleDownloadChunk directly, so rowRetry/rowDownload/rowCancel are removed. The diagnosis is the read-only task-1 record.

## Owner must test live
with 2 parts the strip shows two small chips labelled "Part 1" and "Part 2", dark and quiet; the playing chip is only slightly brighter and fills as it plays; with about 20 parts the chips show only numbers; with 50 parts no text and everything on one row; past 60 chunks a chip stands for several and its title says "Parts a to b"; a click on a chip jumps and plays as the old card click did; the Download button next to the chips opens a small menu upward with Current part, All parts and All joined, each disabled with its exact reason when it cannot work; a failed chunk shows one line "Part N failed: <reason>" with a working Retry above the footer, and no line otherwise; the stats text sits in the Text head beside the TEXT label and the footer has no stats text; the Reader column is gone in the plain write view and the text uses the full width; the Tag button sits at the right end of the Text head, opens the Reader as the drawer on the right with the same layout as before, and closes again to the full-width text; the Mixer and the clip editor still open full width and their Close buttons work; the top bar shows the voice name beside the provider dropdown; the primary button reads "Narrate" everywhere, including its disabled reasons; the resume, cap and paused messages appear in the footer area, not in the Reader; the phone layout keeps the strip on its own full-width row with 28px chips; Space and Left and Right seeking still work; the Requests counter changes only through Narrate and Retry.

## Known bugs / gaps
- The app still says "chunk" in the stats text and logs while the chips say "Part".
- The Reader panel still exists as the host of the Mixer, the editor and the Tag library.
- The old Reader collapse icons are untouched.
- Dead code left by earlier tasks: src/ChunkList.jsx and src/chunkRow.jsx stay in the tree with their tests; their App.css rules stay (the 768px block is hash-pinned).
- The strip's selected chunk is not saved; reload/Clear resets it.
- Past 60 chunks one segment stands for several chunks (group size ceil(count/60)); the title says "Chunks a to b".
- pauseNotes is still written by the pause report and cleared by resets but no longer rendered; removing it would retarget pause tests.
- Audio, layout, hover, click and playback cannot be proven here; the owner's live list is the real gate.

## Next steps
1. Owner runs lint and the vship build, live-checks the list, commits. vship stages code/tests/package/CHANGELOG/docs/backup-log but not docs/handoff or docs/ui-redesign-plan.md, so git add those two separately (vdocs).
2. Backup counter is 4; the next backup resets it and adds its row.
3. Next batches, in order: (1) merge the Mixer and the clip editor into one editing view with one timeline (one ruler, one playhead, one colour language) and remove the Reader panel concept; (2) canvas colours from CSS variables; (3) palette tuning; (4) one signature motion piece.

## Files not yet committed
- new: src/ChunkStrip.jsx, src/DownloadMenu.jsx, tests/readerIdleSource.test.mjs, tests/downloadMenuSource.test.mjs, docs/write-view-diagnosis.md, docs/chunk-strip-diagnosis.md
- changed: src/App.jsx, src/App.css, src/chunkStrip.js, src/TextIconRow.jsx, src/PlayerBar.jsx, src/scheduler.js, src/ProjectsCard.jsx, and the retargeted tests listed under What was done
- package.json (0.2.340-beta), CHANGELOG.md (0.2.340-beta), docs/backup-log.md (counter 4)
- docs/handoff.md (this file), docs/ui-redesign-plan.md (appended)
vship stages code/tests/package/CHANGELOG/docs/backup-log, not docs/handoff.md or docs/ui-redesign-plan.md; vdocs stages docs/handoff.md, docs/ui-redesign-plan.md, docs/chunk-strip-diagnosis.md and docs/batch.md.