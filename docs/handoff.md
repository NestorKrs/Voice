# Handoff
Date: 2026-12-18. Version: 0.2.341-beta. Backup counter: 1 in docs/backup-log.md. This file is current.

## What was done
0.2.337-beta (2026-12-18): Visual redesign pass 1, CSS only (no .jsx or .js in src touched). Six tasks: 1 style inventory (docs/ui-inventory.md), 2 two literals to var(--danger)/var(--accent-text) with the :root block unchanged, 3 palette/radius/elevation/type tokens plus the Instrument Sans face and the mono list, 4 matte surfaces and controls, 5 motion tokens/transitions/pop-in/reduced-motion, 6 this handoff and docs/ui-redesign-plan.md. All six DONE; 2384 pass, 0 fail.
0.2.338-beta (2026-12-18, review FIX t_2a27bbb6): .fullscreen-exit given transition none and animation none, matching .fullscreen-play, after measurement showed it had inherited the redesign's global button transition; version bump, one CHANGELOG line and counter 2 with it. 2384 pass, 0 fail.
20261218-2 (0.2.339-beta): chunk strip batch. Task 1 DONE: docs/chunk-strip-diagnosis.md (read-only, 40 lines, answers a-k, Risks and Proposal). Task 2 DONE: src/chunkStrip.js (35 lines) and tests/chunkStrip.test.mjs (96 lines; MAX_SEGMENTS 60, groupSize ceil(count/60), buildStrip priority failed > playing > generating > queued > partial > played > ready). Task 3 DONE: src/ChunkStrip.jsx (42 lines), App.css strip states with literal fallbacks, 20px/2px/3px, 28px phone, four hide-list extensions, tests/chunkStripSource.test.mjs (77 lines). Task 4 DONE: App.jsx wiring (stripSel, buildStrip, selected/failed detail, Play/Download/Retry with the old disabled/title rules, reset clears) and tests/chunkStripWiringSource.test.mjs (45 lines). Task 5 DONE: Reader chain no longer renders ChunkList; row-only wrappers/ref entries and handleCancel removed; refactorMoves/chunkRowSource/progressStore assertions retargeted; ChunkList.jsx/chunkRow.jsx remain dead modules with their tests. Task 6 DONE: this handoff and docs/ui-redesign-plan.md. 2400 pass, 0 fail.
20261218-3 (0.2.340-beta): write view rewrite. Task 1 DONE: the primary button reads "Narrate" in scheduler.js, ProjectsCard.jsx, PlayerBar.jsx and TextIconRow.jsx, plus the copy tests. Task 2 DONE: src/chunkStrip.js labelMode/labelFor, src/ChunkStrip.jsx (presentational labelled strip), tests/chunkStrip.test.mjs additions. Task 3 DONE: src/DownloadMenu.jsx, the chip palette, chunk-failure and download-menu rules in App.css, tests/downloadMenuSource.test.mjs, and the retargeted chunkStripSource/chunkStripWiringSource/chunkRowSource/mixerLayoutSource/mixerVideoDockSource/refactorMoves/clipEditorSource/clipEditorGatingSource/headerSwitchFrontPageSource/auditLeftoversSource tests. Task 4 DONE: stats moved into the Text head, one Download menu in the footer (Current part / All parts / All joined), ChunkFailure above it, the Reader download card removed, the Tag library opened as the Reader drawer, the note strip moved above ChunkFailure. Task 5 DONE: the reader-idle class and its App.css rules, the Tag button moved into the Text head (text-head-tags, margin-left auto), topbar-voice added, the note strip in the footer, tests/readerIdleSource.test.mjs (7 tests). Task 6 DONE: this handoff and docs/ui-redesign-plan.md. 2414 pass, 0 fail.
20261218-4 (0.2.341-beta): write view polish. Task 1 DONE: docs/polish-diagnosis.md (read-only, answers a-j with file:line and raw code, Risks and Proposal). Task 2 DONE: one slider design everywhere (3px track, 14px round text thumb, value as text right, 46/54px pill variables gone), flat layout (no cards), serif reading surface (Literata, --text-reading, 860px then 1462px measure per the owner's +70% request), Ctrl+wheel max 300%. Task 3 DONE: find reduced to a Text-head icon, no slash/tag/pause insertion from the find box, editor slash menu 280px/260px/28px rows, old row and slash branches gone, tests/findIconSource.test.mjs (11). Task 4 DONE: compact Tag library (name-only rows, no play icon, click again stops, 340px drawer, handle hidden, search by tag/category label only), tests/libraryCompactSource.test.mjs (5). Task 5 DONE: soft reading surface and flat layout completed, handoff. Task 6 DONE: this file and docs/ui-redesign-plan.md. 2430 pass, 0 fail.

## Verified here
- Full npm test after bookkeeping (raw summary):
```
ℹ tests 2430
ℹ suites 10
ℹ pass 2430
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 20305.982465
```
- Build: npx vite build --outDir /tmp/dist-check --emptyOutDir exit 0 (pre-existing 500 kB chunk-size warning; no error).
- Wiring proof: findOpen defined once and read by the icon/close/Escape/group; text-find defined once in App.jsx and its CSS rules once; the rowState helper is still used and no stale import remains; the duplicate check prints only the pre-existing `const chunks`; node --check on src/libraryModel.js and src/shortcuts.js passes.
- CSS: the find group/icon hide rules and the 340px library-open rules are in App.css once each per order; the phone block has the one-line group rules and no library-open override; the old .find-row/.library-play-icon/.library-sentence rules are gone.

## Owner must test live
- No card frames anywhere in the write view; the text sits on the softer graphite surface with the darker top, player and status bars each separated by one thin line; the text is serif, soft off-white (not pure white), with a margin on both sides and a readable width on a wide window and a 16px margin on a phone; the weight and leading sliders in Settings still change the text, and Ctrl+wheel zoom still works (now to 300%); typing, 150k paste smoothness, find match scrolling, the highlight, the selection speaker icon and word/sentence highlight alignment are unchanged; every slider is a thin track with a round thumb and the value as text to its right; the Settings switches look exactly as before.
- The find icon in the Text head opens a small field with 0 / 0 and arrows, finds and scrolls as before, Escape or the icon closes it and clears the matches; typing a slash in the find field no longer opens any menu; typing a slash in the text opens a small compact context menu with searchable tags and break presets and inserting works.
- The Tag library drawer is about 340px wide, rows show only the tag name and Insert, clicking a row plays its sample and clicking it again stops it, there is no play icon, search finds tags by name and category label, Insert still inserts at the caret; the Mixer and clip editor layouts are unchanged; the phone layout still stacks and nothing overflows at 360px; the Requests counter never changes.

## Known bugs / gaps
- The app still says "chunk" in the stats text and logs while the chips say "Part".
- The Reader panel still exists as the host of the Mixer, the editor and the Tag library.
- The old Reader collapse icons are untouched.
- Dead code left by earlier tasks: src/ChunkList.jsx and src/chunkRow.jsx stay in the tree with their tests; their App.css rules stay (the 768px block is hash-pinned).
- The strip's selected chunk is not saved; reload/Clear resets it.
- Past 60 chunks one segment stands for several chunks (group size ceil(count/60)); the title says "Chunks a to b".
- pauseNotes is still written by the pause report and cleared by resets but no longer rendered; removing it would retarget pause tests.
- The textarea has no focus ring (task 2 sets outline none only on the textarea); the slash menu placement is unchanged (below its container, no flip above the caret); Literata is present, so the ABSENT gap does not apply.
- Audio, layout, hover, click and playback cannot be proven here; the owner's live list is the real gate.

## Next steps
1. Owner runs lint and the vship build, live-checks the list, commits. vship stages code/tests/package/CHANGELOG/docs/backup-log but not docs/handoff or docs/ui-redesign-plan.md, so git add those two separately (vdocs).
2. Backup counter is 1; the next backup resets it and adds its row.
3. Next batches, in order: (1) merge the Mixer and the clip editor into one editing view with one timeline (one ruler, one playhead, one colour language) and remove the Reader panel concept; (2) canvas colours from CSS variables; (3) palette tuning; (4) one signature motion piece.

## Files not yet committed
- new: docs/polish-diagnosis.md, tests/findIconSource.test.mjs, tests/libraryCompactSource.test.mjs
- changed: src/App.jsx, src/App.css, src/theme.css, src/TextReadView.jsx, src/shortcuts.js, src/LibraryPanel.jsx, src/libraryModel.js, and the retargeted tests (slashMenuSource, libraryLayoutSource, libraryModel, clipEditorSource, mixerVideoBoxSource, mixerVideoDockSource)
- package.json (0.2.341-beta), CHANGELOG.md (0.2.341-beta), docs/backup-log.md (counter 1)
- docs/handoff.md (this file), docs/ui-redesign-plan.md (appended), docs/polish-diagnosis.md (task 1)
vship stages code/tests/package/CHANGELOG/docs/backup-log, not docs/handoff.md or docs/ui-redesign-plan.md; vdocs stages docs/handoff.md, docs/ui-redesign-plan.md, docs/polish-diagnosis.md and docs/batch.md.