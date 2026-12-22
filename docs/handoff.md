# Handoff — voice 0.2.364-beta

Date: 2026-12-22
Version: 0.2.364-beta. Counter 0 (backup done).

## What was done
- Fixed the Mixer panel video lane cut in half on screen. The lanes grid used `max(123.2px, equal-share)` per lane with `overflow: hidden`, so on shorter screens the fixed grid overflowed the lanes container and the bottom VIDEO lane was clipped. Changed `--mixer-lane-h` to the equal share of the available height (no minimum clamp) and restored the vertical stretch chain (`align-self: stretch` on `.mixer-timeline-rows`, `flex: 1` on `.mixer-lanes-wrap` and `.mixer-lanes`) so all four lanes always exactly fill the container with none clipped.
- Retargeted tests/mixerLaneHeightSource.test.mjs (height: 100% -> flex: 1) and tests/editorParityRulerSource.test.mjs + tests/mixerVideoRailSource.test.mjs (pinned old `--mixer-lane-h: max(123.2px, ...)` string -> equal-share calc with flex: 1 wrap rule).
- Backup: counter reset to 0, row added for 2026-12-22 v0.2.364-beta.

## Verified
- npm test: 2633 pass, 0 fail.
- Build to /tmp/dist-check clean.
- Browser with mocked speech route: 1920x1080 lanes 152px×4 (gridNeeded 656 = wrapper height, video lane bottom = container bottom 887); 1600x900 lanes 107px×4 (476 = 476, bottom 707 = 707); 1366x768 lanes 95px×4 (428 = 428, bottom 659 = 659). All four lanes fully visible, none clipped, at all three viewports.

## Not verified — owner must test live
- Real voice with a video loaded (browser used a mocked speech route and a dummy .mp4).
- The owner's vship/build/live app on the P75 (final gate).
- Lanes shrink below the prior 123.2px minimum on smaller screens (95px at 1366x768) so none clip; owner to confirm that trade-off.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps
- Owner runs vship ("0.2.364-beta: <message>"), which runs lint, build and tests, then commits.

## Files not yet committed
- src/App.css, tests/mixerLaneHeightSource.test.mjs, tests/mixerVideoRailSource.test.mjs, tests/editorParityRulerSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md
