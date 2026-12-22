# Handoff — voice 0.2.364-beta

Date: 2026-12-22
Version: 0.2.364-beta. Counter 3 (BACKUP DUE).
Scope: single bug fix — Mixer panel video lane cut in half on screen. No speechClient, scheduler, audioCache, playerEngine, mix engine or mix render changes.

## What was done
- Fix: Mixer panel video lane cut in half on screen. The lanes grid used `max(123.2px, equal-share)` per lane with `overflow: hidden`, so on shorter screens the fixed grid overflowed the lanes container and the bottom VIDEO lane was clipped (half visible). Changed `--mixer-lane-h` to the equal share of the available height (no minimum clamp) and restored the vertical stretch chain (`align-self: stretch` on `.mixer-timeline-rows`, `flex: 1` on `.mixer-lanes-wrap` and `.mixer-lanes`) so all four lanes always exactly fill the container with none clipped.
- Retargeted tests/mixerLaneHeightSource.test.mjs (height: 100% -> flex: 1, same intent: wrapper fills parent) and tests/editorParityRulerSource.test.mjs + tests/mixerVideoRailSource.test.mjs (pinned old `--mixer-lane-h: max(123.2px, ...)` string -> equal-share calc with flex: 1 wrap rule).

## Verified
- npm test: 2633 pass, 0 fail (final run after bookkeeping).
- Build to /tmp/dist-check clean.
- Browser with mocked speech route and a dummy .mp4 to render the VIDEO lane:
  - 1920x1080: lanesWrap 656px, gridTemplateRows 152px×4, gridNeeded 656 = wrapper height, video lane bottom 887 = container bottom 887, videoLaneFitsWrap true.
  - 1600x900: lanesWrap 476px, gridTemplateRows 107px×4, gridNeeded 476 = wrapper height, video lane bottom 707 = container bottom 707, videoLaneFitsWrap true.
  - 1366x768: lanesWrap 428px, gridTemplateRows 95px×4, gridNeeded 428 = wrapper height, video lane bottom 659 = container bottom 659, videoLaneFitsWrap true.
  All four lanes fully visible, none clipped, at all three standard viewports.
- Measure script: /root/outbox/review/video-lane-fix/measure.cjs (raw heights, scrollHeight vs innerHeight, ancestor chain at all three viewports).

## Not verified — owner must test live
- Real voice with a video loaded (browser used a mocked speech route and a dummy .mp4 to render the VIDEO lane).
- The owner's vship/build/live app on the P75 (final gate).
- Lanes shrink below the previous 123.2px minimum on smaller screens (95px at 1366x768) so none clip; owner to confirm that trade-off is acceptable on their screen.

## Owner live-test list
- Open the Mixer with a video loaded: all four lanes (VOICE/SFX/MUSIC/VIDEO) fully visible, none cut off; the video lane (bottom) shows its full height at 1920x1080, 1600x900 and 1366x768.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps
- Owner reviews the diff, runs vship ("0.2.364-beta: <message>"), which runs lint, build and tests, then commits.
