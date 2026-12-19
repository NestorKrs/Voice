# Handoff — 20261219 Mixer portrait sizing

Status: 0.2.349-beta, 2495/0, counter 2. This session fixed the Mixer portrait video oversize. Batch 20261219-1 tasks 1-5 are DONE (0.2.348-beta); their details are in CHANGELOG.md. No speech, logic, scheduling, playback, pointer, zoom, drag, cut, trim, fade, loop, duck or export logic was touched.

## What was done

- Task 7: Mixer portrait (9:16) video no longer oversizes. `src/mixVideoWidth.js` gained an optional `maxPx` cap on `videoWidthLimits`/`videoWidthPx`; the cap can sit below the 360px floor (280 for portrait). `src/MixerPanel.jsx` now: the portrait branch pins the dock height to `lanesRect.height`, passes `portraitPanelWidth` as the width cap, disables the size slider with the reason "Portrait video is sized to the lane height.", and adds the `mixer-video-dock-portrait` class. `src/App.css` adds `.mixer-video-dock.mixer-video-dock-portrait` with `width/flex-basis: var(--mixer-video-w)` so the <=1100px 420px cap cannot override it. The portrait slider stays disabled because the width is fixed at the fill; the owner can ask for adjustable-within-cap later.
- Tests: new `tests/mixerVideoPortraitSource.test.mjs` (2 tests: portrait pins dock height/width cap/disabled slider/CSS class) and three new cap cases in `tests/mixVideoWidth.test.mjs`. Retargeted the exact 4-arg helper string in `mixerVideoWidthSource`, `mixerVideoDockSource`, `mixerVideoUiSource`, `mixerVideoPanelSource`, and replaced the brittle 400-char boundary window in `mixerVideoSplitSource` with a structural "inside the dock" check. `npm test` 2495/0.
- Bookkeeping: version 0.2.349-beta, CHANGELOG entry, backup-log counter 2 + row, this handoff.

## Verified

- Unfiltered `npm test`: 2495 tests, 10 suites, 2495 pass, 0 fail, 0 cancelled/skipped/todo (about 22.2 s). Before this task: 2490/0 (0.2.348).
- `npx vite build --outDir /tmp/dist-check` succeeds.
- Browser (Playwright preview, real files): at 1920x1080 the 9:16 dock is 280x496 with a 260x399.6 video box and the slider disabled; before the fix it was 926x1748 with a 906x1612 picture. The same 280x496/260x399.6/disabled result holds at 1366x768, 1280x720 and 1024x768. Landscape 16:9 stays 926x496/906x379 and square 1:1 926x496/906x401; their slider 0 gives 360x496 and 100 gives 926x496. Landscape at 1024 is 420x478/400x364 (the <=1100px media query), lanes 451.1 wide and 496 tall.
- `wc -l`: handoff under 80; the new/changed test files under their normal sizes; `node --check` clean on the changed .js files.

## Not verified — the owner must test live

- `.jsx`/`.css` are not compiled in this sandbox; the owner's `vship` build/live browser is the real check. `npm run build`/`lint`/`dev` were not run (no network/system-wide install allowed).
- The measured numbers use the Playwright preview at 1920x1080 and 1366x768/1280x720/1024x768; the owner's real browser chrome height changes `availableHeight`, so the exact 280/260/399.6 can shift by a pixel or two. The cap logic is the invariant.
- The portrait slider is disabled; if the owner wants it adjustable within the cap, that is a design change, not this fix.
- The owner's +10% lane-height idea is NOT implemented (see Open decisions).

## Known gaps

- Pass 2 items from the editor-unification plan are still pending: the clip editor's ruler/lane header column, the Mixer voice lane cut markers, the shared timeline/direct switching, and the video lane preview moving into that layout.
- The portrait slider is disabled; no free resize while a portrait video is loaded.

## Live-test list

- Load a 9:16 video at 1920, 1366, 1280 and 1024: the dock is 280 wide, its height equals the four-lane height (496 at the measured layout), the picture fits inside, and the size slider is disabled with the reason tooltip; nothing doubles to 926 wide or grows past the lanes.
- Load 16:9 and 1:1: the dock is 926x496 at 1920 (420x478 at 1024), the slider still moves 0→100 and the dock follows, and the picture is not clipped.
- At 1024 the portrait dock is still 280, not the old 420 media-query width.
- No overlap with the player bar/seat area; the lanes and dock stay inside their row.

## Open decisions

- The owner's +10% per lane idea (4 lanes = 40% more lane content height) was not implemented. Notes: lanes are 112px each with 16px gaps (4x112+3x16=496); +10% per lane is 123.2px, and the block becomes 4x123.2+3x16=540.8, +44.8px (about 9% of the 496 span, not 40% of it). Portrait width is aspect-locked (width = height x 9/16), so more height gives proportional width, not 40%; horizontal width is still capped at half the stage width, so the gain is mostly vertical. The lane grid is `minmax(112px, 1fr)` with `overflow: hidden`, so a taller minimum only helps if the stage area has vertical room; otherwise lanes clip rather than grow. Whether to scale the gaps too, and how to handle short viewports, is the owner's call.
- Pass 2 (structure) order from the editor-unification plan.

## Next steps in order

1. If the owner wants the +10% lane height: change the `minmax(112px, 1fr)` minimum to 123.2px (or a new lane-height variable), decide the gap handling, test 1024x768/1366x768/1920x1080 for clipping/player overlap, then let the existing portrait/height recompute follow. The dock is already pinned to the lanes height, so no dock change should be needed.
2. Pass 2: the clip editor lane layout, Mixer cut markers, shared timeline, and video preview in the same layout.

## Files not yet committed

- No git in the sandbox (.git is not synced); the owner commits from his machine. Nothing outside /workspace/voice was written.