# Handoff — 20261219 Mixer lane +10% and portrait cap

Status: 0.2.350-beta, 2495/0, counter 3. This session implemented the owner's +10% lane minimum and kept the portrait cap from 0.2.349-beta. Batch 20261219-1 tasks 1-5 are DONE (0.2.348-beta). No speech, logic, scheduling, playback, pointer, zoom, drag, cut, trim, fade, loop, duck or export logic was touched.

## What was done

- Task 8 (this handoff): `.mixer-lanes` grid minimum changed from 112px to 123.2px per lane (`minmax(123.2px, 1fr)`), gaps stay 16px. Four lanes go from 4x112+3x16=496 to 4x123.2+3x16=540.8 (+44.8px; the lane content height is 40% taller, the block span about 9% taller because the gaps are fixed). The portrait dock already pins to the lanes height, so the 9:16 dock is 280x540.8 with a 260x440.8 picture and the slider still disabled. 16:9/1:1 docks are 926x540.8 at 1920 (649x540.8 at 1366/1280) with the slider working. At 1024 the existing 420px media-query dock stays (478/514 height for landscape/square, pre-existing) while portrait stays 280x540.8.
- Tests: retargeted the four source assertions from 112 to 123.2 (`mixerVisualSource`, `mixerLaneHeightSource`, `mixerVideoRailSource`, and the pure arithmetic clamp in `mixerLaneHeightSource`). `npm test` 2495/0.
- Bookkeeping: version 0.2.350-beta, CHANGELOG entry, backup-log counter 3 + row, this handoff.

## Verified

- Unfiltered `npm test`: 2495 tests, 10 suites, 2495 pass, 0 fail, 0 cancelled/skipped/todo (about 22.0 s).
- `npx vite build --outDir /tmp/dist-check3` succeeds.
- Browser (Playwright preview, real files, corrected format-aware measure script): 1920/1366/1280/1024, 3 formats, default/slider0/slider100 states. Portrait: dock 280x540.8, video 260x440.8, slider disabled at every viewport; lanes 123.2, lanes block 540.8, docScroll == innerH, overflowX 0. Landscape/square at 1920: dock 926x540.8, video 906x418.2 (16:9) / 906x442.6 (1:1); at 1366/1280 dock 649/606x540.8, video 629x406.5/586x410.3 (16:9) and 629x429.3/586x428.6 (1:1); slider enabled, dock height equals lanes block. 1024 landscape/square: dock 420x478/514 (existing media-query content height, pre-existing; before the 10% it was 420x478 against 496 lanes), video 400x364/400x400; portrait 1024 is 280x540.8/260x440.8. The 1024 non-portrait dock height is a pre-existing media-query behavior, not a 10% regression.
- `wc -l`: handoff under 80; changed test files normal; `node --check` clean on the changed .js files.

## Not verified — the owner must test live

- `.jsx`/`.css` are not compiled in this sandbox; the owner's `vship` build/live browser is the real check. `npm run build`/`lint`/`dev` were not run (no network/system-wide install allowed).
- Real browser chrome height changes availableHeight, so exact 280/260/440.8 can shift by a pixel or two; the cap/lane logic is the invariant.
- The 1024 non-portrait dock height (478/514) is the pre-existing media-query content height, not pinned to the 540.8 lanes; the portrait 1024 dock is pinned. If the owner wants all formats pinned at 1024, that is a separate media-query fix.
- The cap review card t_3fea1968 is running; the FIX card t_b9c83e13 had the measure.cjs/measure-before/after evidence and is still being closed. The 10% review packet/card is the follow-up.

## Known gaps

- Pass 2 items from the editor-unification plan are still pending: the clip editor's ruler/lane header column, the Mixer voice lane cut markers, the shared timeline/direct switching, and the video lane preview moving into that layout.
- The portrait slider is disabled; no free resize while a portrait video is loaded.
- 1024 non-portrait dock height is not pinned to the lanes height (pre-existing media-query behavior).

## Live-test list

- Load a 9:16 video at 1920/1366/1280/1024: the dock is 280 wide, 540.8 tall, the picture 260x440.8, the slider disabled with the reason tooltip; nothing doubles to 926 wide or grows past the lanes.
- Load 16:9 and 1:1: at 1920/1366/1280 the dock is 926/649/606 x 540.8 and the slider moves 0→100; at 1024 the existing 420px dock remains (478/514 height, pre-existing) with the slider working.
- The lanes are 123.2px each with 16px gaps; the lane block is 540.8px; the page does not scroll horizontally and the document height equals the viewport at the measured sizes.
- No overlap with the player bar/seat area; the lanes and dock stay inside their row.

## Open decisions

- The owner's 40% lane-content gain is implemented as a 10% per-lane minimum; the block span gain is 9% (44.8px) because the 16px gaps are fixed. Scaling the gaps or reducing chrome would be needed for a full 40% block gain. The owner accepted the 10% per lane.
- 1024 non-portrait dock height: keep the pre-existing media-query content height, or pin it to the lanes height like portrait. Owner's call.
- Pass 2 (structure) order from the editor-unification plan.

## Next steps in order

1. Wait for/close the cap review card t_3fea1968 and the FIX card t_b9c83e13; the 10% review packet/card is the follow-up.
2. If the owner wants the 1024 non-portrait dock pinned, add the height to the <=1100px media-query rule and re-measure.
3. Pass 2: the clip editor lane layout, Mixer cut markers, shared timeline, and video preview in the same layout.

## Files not yet committed

- No git in the sandbox (.git is not synced); the owner commits from his machine. Nothing outside /workspace/voice was written.