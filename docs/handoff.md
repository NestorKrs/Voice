# Handoff — voice 0.2.367-beta

Date: 2026-12-22
Version: 0.2.367-beta (package.json matches CHANGELOG first entry). Counter 0.

## What was done
- Batch 20261222-2 (Models panel fix, all four tasks done): rows disabled only while audio is actually playing (stopped/idle/paused/failed clickable); provider tabs always clickable; a row pick saves provider+voice at once under the open tab (was sending an undefined provider id, so every pick landed under Fish) and the label + In use mark update at once; Custom ID is a text box with a Confirm button saving only a non-empty typed ID (label text never stored or sent); per-tab lists Fish 2.1/Fish 3/HeyGen/Kokoro; invalid stored pairs (label text or another provider's voice) are replaced on load by the provider's default, a typed custom ID is kept; picks cancel the scheduler, stop audio, clear the error, never clear the cache, make zero speech requests. src/App.jsx, src/ModelsPanel.jsx, src/modelsModel.js; tests/modelsModel.test.mjs (6 new), tests/modelsPanelSource.test.mjs (1 retargeted, 4 new); docs/models-panel-diagnosis-2.md (Task 1 read-only diagnosis).
- Batch bookkeeping: package.json 0.2.366-beta -> 0.2.367-beta; CHANGELOG.md top entry; docs/handoff.md, docs/refactor-handoff.md, docs/batch.md status DONE; docs/backup-log.md Counter 2 -> 3.
- Backup-done message: docs/backup-log.md Counter reset to 0, row added 2026-12-22 0.2.367-beta v0.2.367-beta backup made.

## Verified
- npm test: 2668 pass, 0 fail, 10 suites (full unfiltered run after all edits).
- Vite build clean. App.jsx duplicate check clean.
- Browser check with mocked speech: points 1-8 PASS (idle clickability in-browser; playing/paused/failed code-proven, not headless-reachable).

## Not verified — owner must test live
1. Pick a voice while playing: rows disabled with "Stop playback to change the voice."; after stopping, clickable and applies.
2. Reload: choice kept, incl. typed Custom ID and repaired invalid pair.
3. Button label and In use mark follow the open tab in every provider.
4. Narrate and Retry use the newly picked voice; audio cache not cleared by a pick.

## Known bugs
- None new.

## Open decisions
- Default voice on load-repair is empty ("Random"); flip to first listed voice if preferred.

## Next steps
- Owner runs vship ("Models panel: clicks work and the right voice is sent"), which runs lint, build and tests, then commits.
- Then handoff this file to the next session; nothing left in flight.

## Files not yet committed
- src/App.jsx, src/App.css, src/ModelsPanel.jsx, src/modelsModel.js, tests/modelsModel.test.mjs, tests/modelsPanelSource.test.mjs, package.json, CHANGELOG.md, docs/handoff.md, docs/refactor-handoff.md, docs/batch.md, docs/backup-log.md, docs/models-panel-diagnosis-2.md
