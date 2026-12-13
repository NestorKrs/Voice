# Handoff

Version: 0.2.296-beta (2026-12-13). Backup counter: 1 in docs/backup-log.md (the log read 0; the previous handoff's 5 was stale). No BACKUP DUE.

## State

- Batch 20261213-7 DONE (0.2.296-beta): Task 1 the playback loop paints the playhead, handle and timer through refs every frame and commits the position state at most every 250 ms (POSITION_COMMIT_MS); the loop and the zoomed follow still read the engine position every frame; MixerVideo reads the engine position itself per frame and keeps the caption state only when the subtitle cue changes, so video sync and subtitles no longer wait for the throttled state; the loop stops on pause/unmount. Task 2 wheel zoom composes every delta into one pending view and applies one setMixView per animation frame (cancelled on unmount); the music block drag stores the latest preview and commits the newest crop in one flush per frame, with up/cancel cancelling the pending frame and up committing the final position exactly. Task 3 this handoff.
- 7 new tests in tests/mixerFrameCoalescingSource.test.mjs; 10 source-scan assertions retargeted across 10 test files to the new flush/queue wiring (mixerVideoSource, mixerVideoSplitSource, mixerDragOffsetSource, mixerFadeKeepSource, mixerEdgeCropSource, mixerSnapWiringSource, mixerHistorySource, mixerSubtitleScrub, mixerSrtSource, mixerVideoHeaderSource), each named in the review packet. Full npm test 2225 pass, 0 fail.
- Review follow-up FIX (0.2.295-beta) is unchanged: .oxlintrc.json scopes no-undef to src via an override; clearKeyOutcome (src/settingsStore.js) is the tested UI outcome and App.handleClearKey applies its keySet/notice.
- Earlier 0.2.293-beta state is unchanged: batch 20261213-5 (Export SRT in the Mixer header, no Size title, range label on the ruler, measured VIDEO strip, portrait fill via src/videoSizing.js, fixed-height subtitles, one full screen icon, 11 lint warnings fixed, trim/fade drags untouched).
- The reader and the clip editor are wrapped once, in main.jsx, so a render throw anywhere in <App /> shows the fallback.

## Verified here

- Full npm test: 2225 pass, 0 fail (baseline 2218/0; 7 new tests in mixerFrameCoalescingSource). node --check clean on every changed test .mjs file; the .jsx files cannot be compiled here, so the owner's vship build is the real check. The MixerPanel duplicate check prints no new names (POSITION_COMMIT_MS and flushMusicDrag are each declared once); the new MixerVideo helpers are each declared once.
- Speed/render-count reduction is UNPROVEN in the sandbox (no build, no browser, no React DOM). Not verified here: JSX/CSS compilation, live playback smoothness, wheel/music drag frame rates, video/caption live sync in a real player, and the lint result (oxlint is not installed here).

## Owner must test live

1. Play a mixer voice and confirm the playhead, readout timer and video/caption stay in step with no per-frame re-render; the playhead keeps up after a loop jump, and pause/stop/seek land immediately.
2. Wheel-zoom fast on a trackpad and drag the music block: confirm no zoom or drag movement is lost, one update per frame, and releasing commits the exact final position.
3. Run npm run lint and paste the summary; fix any real no-undef hit (the new .jsx uses engineRef/positionRef and the new helpers; no new deps).
4. Check the full-screen path still works with the new MixerVideo props (positionRef/positionSec/captionSegments) and that the caption line updates while playing and after a seek while paused.

## Known gaps / Unsure

- The retargeted source scans pin the new queue/flush wiring; if the owner prefers the old direct-set shape, the exact assertions are named in the review packet.
- Before-copies were taken for MixerPanel.jsx, MixerVideo.jsx, docs/handoff.md, docs/batch.md, package.json, CHANGELOG.md, docs/backup-log.md and tests/mixerVideoSource.test.mjs. Nine other changed test files have no before-copy (recorded MISSING in the packet), so the reviewer sees the edits but not those originals.
- docs/refactor-plan.md is a plan, not implemented work; the S5 counts are grep counts, not per-test outcomes.

## Open decisions

None blocking. The only judgment calls are the retargeted source-scan assertions (new flush/queue wiring) and the loop-jump choice: the DOM paints the jump at once while the position state catches up on the next throttle tick, keeping state updates at most every 250 ms.

## Next steps

1. Run npm run lint and paste the summary; fix any real no-undef hit it reports.
2. Run the live checks 1-4 above, paste any issue, then commit (vship with the batch's line; vdocs only if the owner wants the docs committed separately).
3. Choose the next speed or extraction task from docs/refactor-plan.md (speed 1-4, then E1-E4).

## Files not yet committed

src/MixerPanel.jsx, src/MixerVideo.jsx, tests/mixerFrameCoalescingSource.test.mjs (new), tests/mixerVideoSource.test.mjs, tests/mixerVideoSplitSource.test.mjs, tests/mixerDragOffsetSource.test.mjs, tests/mixerFadeKeepSource.test.mjs, tests/mixerEdgeCropSource.test.mjs, tests/mixerSnapWiringSource.test.mjs, tests/mixerHistorySource.test.mjs, tests/mixerSubtitleScrub.test.mjs, tests/mixerSrtSource.test.mjs, tests/mixerVideoHeaderSource.test.mjs, docs/handoff.md, docs/batch.md, docs/backup-log.md, package.json, CHANGELOG.md.

## Task log (latest)

- 2026-12-13 batch 20261213-7 (0.2.296-beta): playback loop paints via refs and commits position state at most 250 ms; MixerVideo reads the engine per frame and gates the caption on cue change; wheel composes and flushes one view per frame; music drag flushes one preview per frame and up commits exactly; 7 new tests, 10 source-scan retargets, full npm test 2225/0; JSX/CSS not compiled, speed UNPROVEN, lint/live unverified here. Backup counter 1.
- 2026-12-13 review follow-up FIX (0.2.295-beta): .oxlintrc.json scoped to src via an override (globals preserved); clearKeyOutcome added and used by App.handleClearKey, with tests/clearKeyOutcome.test.mjs (3 behavior tests) and the drop/clearKey source test retargeted to the helper wiring; full npm test 2218/0; JSX/CSS not compiled; lint and live UI unverified here. Backup counter 5, BACKUP DUE.