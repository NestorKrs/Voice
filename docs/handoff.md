# Handoff
Date: 2026-12-18. Version: 0.2.339-beta. Backup counter: 3 in docs/backup-log.md. This file is current.

## What was done
0.2.337-beta (2026-12-18): Visual redesign pass 1, CSS only (no .jsx or .js in src touched). Six tasks: 1 style inventory (docs/ui-inventory.md), 2 two literals to var(--danger)/var(--accent-text) with the :root block unchanged, 3 palette/radius/elevation/type tokens plus the Instrument Sans face and the mono list, 4 matte surfaces and controls, 5 motion tokens/transitions/pop-in/reduced-motion, 6 this handoff and docs/ui-redesign-plan.md. All six DONE; 2384 pass, 0 fail.
0.2.338-beta (2026-12-18, review FIX t_2a27bbb6): .fullscreen-exit given transition none and animation none, matching .fullscreen-play, after measurement showed it had inherited the redesign's global button transition; version bump, one CHANGELOG line and counter 2 with it. 2384 pass, 0 fail.
20261218-2 (0.2.339-beta): chunk strip batch. Task 1 DONE: docs/chunk-strip-diagnosis.md (read-only, 40 lines, answers a-k, Risks and Proposal). Task 2 DONE: src/chunkStrip.js (35 lines) and tests/chunkStrip.test.mjs (96 lines; MAX_SEGMENTS 60, groupSize ceil(count/60), buildStrip priority failed > playing > generating > queued > partial > played > ready). Task 3 DONE: src/ChunkStrip.jsx (42 lines), App.css strip states with literal fallbacks, 20px/2px/3px, 28px phone, four hide-list extensions, tests/chunkStripSource.test.mjs (77 lines). Task 4 DONE: App.jsx wiring (stripSel, buildStrip, selected/failed detail, Play/Download/Retry with the old disabled/title rules, reset clears) and tests/chunkStripWiringSource.test.mjs (45 lines). Task 5 DONE: Reader chain no longer renders ChunkList; row-only wrappers/ref entries and handleCancel removed; refactorMoves/chunkRowSource/progressStore assertions retargeted; ChunkList.jsx/chunkRow.jsx remain dead modules with their tests. Task 6 DONE: this handoff and docs/ui-redesign-plan.md. 2400 pass, 0 fail.

## Verified here
- Full npm test after bookkeeping (raw summary):
  ```
  ℹ tests 2400
  ℹ suites 10
  ℹ pass 2400
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 0
  ℹ todo 0
  ℹ duration_ms 19816.179408
  ```
- Build: npx vite build --outDir /tmp/dist-check --emptyOutDir exit 0 (pre-existing 500 kB chunk-size warning; no error).
- node --check on src/chunkStrip.js and the changed .mjs tests: exit 0.
- Proof after task 5: grep -c rowCancel/rowRetry/rowDownload/handleCancel/ChunkList in src/App.jsx all 0; the Download card (reader-card/card-label Download), ClipEditor and job-note are still present; the duplicate check prints only the pre-existing `const chunks`.
- CSS: the first 768px block's sha256 equals the before-copy; the strip block and the four hide-list extensions are in App.css.
- The diagnosis's task-5 proposal still lists the six wrappers; the strip uses handleRetry/handleDownloadChunk directly, so rowRetry/rowDownload/rowCancel are removed. The diagnosis is the read-only task-1 record.

## Owner must test live
with a text of 3 chunks the strip shows 3 wide segments under the text; with a 50-page text it shows one row, never wraps and never scrolls; past 60 chunks a segment stands for several chunks and its title says "Chunks a to b"; colours follow the states while generating (pulse), when ready, while playing (coral with a progress fill) and after (dimmer); a click on a segment jumps exactly as the old card click did; the detail line shows the chunk state and, for a failed chunk, the exact reason, with Retry working and the Requests counter changing only through Retry; Play and Download in the detail line do what the old card buttons did and are disabled with the same reasons; the Reader column no longer lists cards but still shows the Reader note strip, the Download card and the Editor card; the Mixer, the clip editor, the Tag library and their Close buttons still work; the strip disappears in text fullscreen, in the clip editor, in the Mixer and in the Tag library; the phone layout shows a 28px strip; Space, Left and Right seeking still work; recalling a project and Clear reset the selection; the Requests counter never changes from just looking at or clicking segments.

## Known bugs / gaps
- Dead code left by task 5: src/ChunkList.jsx and src/chunkRow.jsx stay in the tree with their tests; their App.css rules stay (the 768px block is hash-pinned, so the phone card rules were not removed).
- The strip's selected chunk (stripSel) is not saved; reload/Clear resets it.
- Past 60 chunks one segment stands for several chunks (group size ceil(count/60)); the title says "Chunks a to b".
- pauseNotes is still written by the pause report and cleared by resets but no longer rendered; it has remaining set/clear uses, so it was not removed and removing it would retarget pause tests.
- Audio, layout, hover, click and playback cannot be proven here; the owner's live list is the real gate.

## Open decisions
- Whether the dead ChunkList/chunkRow modules should be deleted in a later cleanup (the batch says keep them).
- The 768px phone card rules remain because the block is hash-pinned; remove in a separate CSS cleanup.

## Next steps
1. Owner runs lint and the vship build, live-checks the list, commits. vship stages code/tests/package/CHANGELOG/docs/backup-log but not docs/handoff or docs/ui-redesign-plan.md, so git add those two separately (vdocs).
2. Backup counter is 3; the next backup resets it and adds its row.
3. Next batches, in order: (1) Reader column layout now that the cards are gone (move the Download and Editor cards, reclaim the width); (2) merge the Mixer and the clip editor into one editing view with one timeline look; (3) canvas colours from CSS variables; (4) palette tuning; (5) one signature motion piece.

## Files not yet committed
- src/ChunkStrip.jsx (new, 42 lines), src/chunkStrip.js (new, 35 lines), tests/chunkStrip.test.mjs, tests/chunkStripSource.test.mjs, tests/chunkStripWiringSource.test.mjs, tests/refactorMoves.test.mjs (retargeted), tests/chunkRowSource.test.mjs (retargeted), tests/progressStore.test.mjs (retargeted)
- src/App.jsx (strip wiring, Reader chain, removed handlers), src/App.css (strip styles and hide extensions)
- package.json (0.2.339-beta), CHANGELOG.md (0.2.339-beta), docs/backup-log.md (counter 3)
- docs/handoff.md (this file), docs/ui-redesign-plan.md (appended), docs/chunk-strip-diagnosis.md (task 1)
vship stages code/tests/package/CHANGELOG/docs/backup-log, not docs/handoff.md or docs/ui-redesign-plan.md; vdocs stages docs/handoff.md, docs/ui-redesign-plan.md, docs/chunk-strip-diagnosis.md and docs/batch.md.