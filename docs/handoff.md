# Handoff — Rejected SFX/Music drops no longer move the Mixer lanes

Date: 2026-12-21
Version: 0.2.361-beta (was 0.2.360-beta). Counter 0 — backup made 2026-12-21.
No scheduler, wiring, speech, player, mix engine, clip-play, cut/trim/fade/loop/duck/export or pointer/zoom logic touched.

## What was done
- src/MixerPanel.jsx: removed the inline lane warnings rendered as direct children of .mixer-lanes (the SFX warning after the SFX track row, the MUSIC warning after the MUSIC track row). Each warning div was an extra grid row in .mixer-lanes (grid-template-rows minmax(123.2px, 1fr), gap 16px), so a rejection pushed MUSIC down one row (~140 px) and inflated the lanes box until the loop/range buttons sat under the Audio library.
- Rejection now reports through the bottom status bar and the event log only, with the exact same wording: musicFileRejection / checkEffectAdd / load failures and the voice gate for drop, hidden file picker and AudioLibrary add buttons on both lanes (wrong type, too large, too long, clip limit). Rejected adds change nothing: no clip added, existing music kept, no lane moves or resizes.
- Removed the now-write-only musicWarning/sfxWarning states and the .mixer-warning rule from src/App.css. Non-add failures (voice-change music/sfx reload, Alt+drag dup) still report via showStatus with identical wording.
- tests/mixerMusicDropSource.test.mjs, tests/mixerLayoutFixSource.test.mjs, tests/mixerMusicButtonSource.test.mjs, tests/mixerSfxLaneSource.test.mjs: retargeted to assert no inline lane warning markup remains and the status bar/log carry the reason. tests/mixerEdgeSource.test.mjs: dropped the obsolete setMusicWarning('') assertion.

## Verified
- npm test: 2594 pass, 0 fail, 10 suites.
- npx oxlint src: exit 0, no warnings or errors.
- Build to /tmp/dist-check clean.
- Browser harness at 1920x1080, 1600x900 and 1366x768 (raw output in measure.out, summarized in packet.md, voice loaded before the drops): SFX lane, Music lane and loop button geometry identical before/after dropping .mp4 on the SFX lane (wrong-type rejection, status bar only, 0 px) and .txt on the Music lane (0 px); .mp4 on the Music lane is routed as video by the pre-existing panel rule (a successful video add, lane top unchanged, width and loop move as a video add does). A valid .wav still adds to the music lane when a voice is loaded, with no lane movement.

## Not verified — owner must test live
- Real OS file pick and drag/drop onto lanes; real audio output.
- Build and live app via the owner's vship on the P75 (final gate).

## Known bugs
- None new.

## Open decisions
- None.

## Next steps in order
- Owner reviews the diff, runs vship ("<version>: <message>") which runs lint, build and tests, then commits.

## Files not yet committed
- src/MixerPanel.jsx, src/App.css, tests/mixerMusicDropSource.test.mjs, tests/mixerLayoutFixSource.test.mjs, tests/mixerMusicButtonSource.test.mjs, tests/mixerSfxLaneSource.test.mjs, tests/mixerEdgeSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md; review packet under /root/outbox/review/voice-0.2.361-mixer-reject-lane-warning/ (measure.cjs, measure.out, packet.md).
