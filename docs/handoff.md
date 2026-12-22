# Handoff — voice 0.2.368-beta

Date: 2026-12-22
Version: 0.2.368-beta (package.json matches CHANGELOG first entry). Counter 1.

## What was done
- Batch 20261222-3 (two tasks, both done):
  1. Fix: Mixer range handles — the ruler gets `pointer-events: auto` so handles receive pointer events, and each handle gains a `::before` hit-area inset (-14px top, -3px sides) for reliable dragging; added tests/mixerRangeHandleHitSource.test.mjs. src/App.css.
  2. Cleanup: consolidated duplicate 0.2.365/0.2.366 CHANGELOG headings; simplified LaneHeader volume calc; removed unused ModelsPanel onClose, MixerPanel selectedVoice, and dead sfxRows const; retargeted tests/mixerSliderSizeSource.test.mjs. src/LaneHeader.jsx, src/ModelsPanel.jsx, src/MixerPanel.jsx, CHANGELOG.md, tests/mixerSliderSizeSource.test.mjs.
- Batch bookkeeping: package.json 0.2.367-beta -> 0.2.368-beta; CHANGELOG.md top entry; docs/handoff.md, docs/refactor-handoff.md, docs/batch.md status DONE; docs/backup-log.md Counter 0 -> 1.

## Verified
- npm test: 2671 pass, 0 fail, 11 suites (full unfiltered run after all edits).
- Vite build clean. App.jsx duplicate check clean.

## Not verified — owner must test live
1. In the Mixer, set a range with I and O, drag both handles; click and Shift+drag on the ruler.
2. Lint shows 3 warnings.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps
- Owner runs vship ("Mixer range handles drag; CHANGELOG deduped; dead props and const removed"), which runs lint, build and tests, then commits.
- Then handoff this file to the next session; nothing left in flight.

## Files not yet committed
- src/App.css, src/LaneHeader.jsx, src/ModelsPanel.jsx, src/MixerPanel.jsx, CHANGELOG.md, tests/mixerRangeHandleHitSource.test.mjs, tests/mixerSliderSizeSource.test.mjs, package.json, docs/handoff.md, docs/refactor-handoff.md, docs/batch.md, docs/backup-log.md