# Handoff — voice 0.2.367-beta

Date: 2026-12-22
Version: 0.2.367-beta. Counter 3.

## What was done
- Batch 20261222-2 Task 1 (read-only): diagnosis in docs/models-panel-diagnosis-2.md (baseline npm test 2658/0). Browser check with mocked speech at 127.0.0.1:4173/voice/app/: tabs Fish 2.1 / Fish 3 / HeyGen / Kokoro, row counts 3 / 3 / 10 / 0, every pick saves provider and voice at once with the button label updating. Five PROVEN causes and one UNPROVEN listed in the diagnosis.
- Batch 20261222-2 Task 2 (code + tests): src/App.jsx disables Models rows only while playing (isBusy = status === 'playing') and repairs an invalid stored (provider, voice) pair on load; src/ModelsPanel.jsx tabs always clickable, a pick sends the open tab's provider id, the In use mark compares the open tab, Custom ID is a text box with a Confirm button saving only a non-empty typed ID; src/modelsModel.js gains modelVoiceIsValid/modelStoredVoices (default voice is empty, i.e. Random; a typed custom ID is kept). Ten new tests, one source assertion retargeted; npm test 2668/0; Vite build clean.
- Batch 20261222-2 Task 3 (browser proof): points 2-5 and 8 verified live; point 1 verified live while playing (rows disabled, exact reason) and code-proven for paused / stopped / idle / failed; point 6 verified live by seeding invalid storage (label text as voice, another provider's named voice, typed custom ID kept). Playing past the first frame, paused and failed states are not reachable headless (NOT RUN) and are code-proven instead.
- Batch 20261222-2 Task 4 (docs): this file, docs/refactor-handoff.md, docs/batch.md status line.

## Verified
- npm test: 2668 pass, 0 fail, 10 suites. Vite build clean. Browser check PASS for every reachable point (Task 3 rows).

## Not verified — owner must test live
1. Pick a different voice while playing: rows disabled with "Stop playback to change the voice."; after stopping, rows are clickable and the pick applies.
2. Reload the page: the choice is kept, including a typed Custom ID and a repaired invalid pair.
3. The voice button label and the In use mark follow the open tab in every provider.
4. Narrate and Retry use the newly picked voice; the audio cache is not cleared by a pick.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps
- Owner runs vship ("Models panel: clicks work and the right voice is sent"), which runs lint, build and tests, then commits.
