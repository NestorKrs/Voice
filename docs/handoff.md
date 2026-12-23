# Handoff

Date: 2026-12-23 | Version: 0.2.370-beta (package.json matches CHANGELOG first entry) | Backup counter: 3 (docs/backup-log.md)

## What was done
- Batch 20261223-1 (four tasks, all done): 1. Mixer download works without music (music gate removed from mixExportDisabledReason and onDownloadMix, 'voice' file base, totalSec = range ? max(voiceSec, range.outSec) : voiceSec). 2. Clip editor controls overhaul (blade removed; trash becomes X and removes all cuts in one undo step; cut at pauses replaces cut at sentences; three buttons at the bottom of the voice lane header; Select all round button). 3. Clip editor cache + soft tab fade (loadEditor cache, view-in keyframes). 4. Read-only lane merge plan (docs/mixer-lane-merge-plan.md).
- This turn 0.2.370-beta: loop icon uses the shared play-active class and the shared highlight rule (src/ClipEditor.jsx, src/App.css); X also deletes the selected marker (src/ClipEditor.jsx); the Select all group sits next to the Selected n/N counter and the clip length moved from the lane header to the row's right end in teal (src/ClipEditor.jsx, src/App.css). One source assertion retargeted in tests/mixerFxButtonsSource.test.mjs and one test retargeted/rewritten in tests/clipEditorHeadFixSource.test.mjs for the new class and row layout.
- Bookkeeping: package.json 0.2.369-beta -> 0.2.370-beta; CHANGELOG.md top entry; docs/handoff.md, docs/clip-editor-handoff.md task log/Verified/Version; docs/backup-log.md Counter 2 -> 3 and a 0.2.370-beta row.

## Verified here
- npm test: 2671 pass, 0 fail, 11 suites (full unfiltered run after all edits).
- Vite build clean. App.jsx duplicate check clean (no App.jsx changes this turn).
- Browser at 1600x900 and 1366x768: loop ON computed background rgba(79,169,162,0.16), color rgb(107,209,200), border rgb(79,169,162), identical to the Mixer Loop playback ON; clip length at the row's right end color rgb(79,169,162); Select all group directly after the count; document scrollHeight == innerHeight (no overflow).

## Owner must test live
1. Loop icon in the Clip editor voice lane header: on/off highlight matches the Mixer loop icon.
2. Select a marker, press X: it deletes (undo restores). Backspace/Delete still work.
3. The Select all group next to the count and the clip length at the row's right end in teal; check narrow/phone widths.
4. The previous batch's live list: download with no music, the three buttons' position, cut at pauses then X then Undo, select all round button states, reopen instant, tab fade.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps
1. Owner runs vship "Clip editor loop highlight, X marker delete, Select all group and clip length placement" (runs lint, build and tests, commits).
2. Then handoff this file to the next session; nothing left in flight.

## Files not yet committed
- src/ClipEditor.jsx, src/App.css, package.json, CHANGELOG.md, tests/mixerFxButtonsSource.test.mjs, tests/clipEditorHeadFixSource.test.mjs, docs/handoff.md, docs/clip-editor-handoff.md, docs/backup-log.md, docs/lessons.md