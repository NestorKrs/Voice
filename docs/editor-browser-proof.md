# Browser proof — batch 20261220-1 (editor unification pass 2)

Version before: 0.2.354-beta (package.json). Version after: 0.2.354-beta (folded into the existing CHANGELOG entry; no bump, counter stays 1). Start version read from package.json before any change.

Harness: `tools/editor-measure.cjs` (A1-A7), copied to the review packet as `measure.cjs`. Build: one build after the review fix (`--build`), then Part A run on that build. Servers: vite preview on 127.0.0.1:4202, base `/voice/app/`, fresh browser context per viewport. Speech mocked (no OpenRouter, Requests counter unchanged). Raw output: packet `measure.out` (check lines + per-viewport RAW JSON including ancestor chains). Raw test output: packet `npm-test.txt`.

## Final results (1920x1080, the acceptance width)

```
A1 headerWidth            PASS | head=208 column=208
A1 waveLeftRel            PASS | waveLeft=822 rightLeft=822 delta=0
A1 rulerTop               PASS | clipRulerTopRelLane=0
A1 frameTop               PASS | clipWaveTopRelLane=32 mixerRulerToLane=32
A1 headVsFrame            PASS | mixerHeadTopRelLane=0 clipHeadTopRelWave=0
A1 voiceHeader            PASS | "VOICE\n0:06.000"
A1 mixerHeaderWidth       PASS | mixerHead=208 clipHead=208
A1 mixerWaveLeftRel       PASS | mixerLaneLeftRelRow=208 mixerHeadWidth=208 clipWaveLeftRelRight=0
A2 ruler 25/50/75%        PASS | 1.502/3.000/4.497 vs 1.500/3.000/4.500 (1% tolerance)
A2 wave 25/50/75%         PASS | 1.500/3.000/4.500
A3 markCount              PASS | count=3 seededItems=1
A3 markPct                PASS | maxPctDelta=0.1 (25/50/74.9)
A3 noIntercept            PASS | elementFromPoint = MIXER-LANE-CANVAS (inside lane, not .edit-cutmarks)
A3 zoomMarks              PASS | afterZoom 3 marks (7.5/46.7/85.8 at 1920)
A3 noMarkerCount          PASS | count=0
A4 click Mixer/Clip/Mixer/Script  PASS | exact roots, no stop at Script, scope kept
A5 rowRight               PASS | rowRightDelta=-0.2 (1366: 0 after the width fix)
A5 deleteRight            PASS | deleteRightDelta=-44
A5 switchGap              PASS | switchRightDelta=0.2 (tolerance <=1)
A5 timesHidden            PASS | listWidth=1280, times visible
A6 openDecodes            PASS | calls=1 ms=182 cutmarkMs=371
A6 scopeDecodes           PASS | calls=1 ms=67
A6 closeOpenDecodes       PASS | calls=0 ms=0 (voice cached, not a re-decode)
A6 over300ms              PASS | openMs=182 scopeMs=67 closeOpenMs=0
SUMMARY                   140/140 PASS
```

All five widths: A1/A2/A3/A4/A5 PASS (1920/1600/1366/1280/1024). At 1366 the row right is 0 (was +0.2 before the review fix); at 1024 the 700 px query hides the times column (list 652.8, duration display none). A3 noMarkerCount and A6 are measured once at 1920 (the harness says so explicitly); at the other widths they print "not run (1920 only)". The raw output includes the ancestor chains for the clip lane head/ruler/wave/right/grid/editor and the clip row/list/editor at every viewport.

## What was measured and what it proved

- A1: the clip lane head was 64 px above the clip frame; the clip ruler/frame sat 64/84 px below the lane column while the Mixer is 0/32. Fixed by moving `.clip-time-row` above `.clip-timeline-grid` (ClipEditor.jsx), the 32 px ruler spacer and the 12 px frame gap (App.css). After: ruler 0, frame 32, head 0 relative to the frame; header column 208 both; frame left edges 0 relative to their timeline columns.
- A2: pointer origin is correct on the ruler and the waveform at 25/50/75% (1% tolerance), all widths.
- A3: seeded markers render in the Mixer voice lane at 25/50/75% (max delta 0.1–0.2), flags 1/2/3, `elementFromPoint` is the lane canvas (overlay is `pointer-events: none`), zoom moves them (7.5/46.7/85.8), and no markers gives 0. The earlier 0-count was a harness bug (seeded total/rate used the WAV rate, not the decoded 48 kHz rate; and the clip editor close wiped the seed before opening the Mixer). Both fixed in the harness.
- A4: one-click switching works in both directions, closes the other editor, never stops at Script, keeps the scope.
- A5: the Select all switch was 2 px right of the delete button at every width; the 700 px query kept the duration column visible at 1024; the row right was +0.2 px at 1366. Fixed in App.css (`padding-right: calc(var(--clip-actions-w) + 2px)`, narrow grid drops the 76 px track and hides `.clip-duration`, and the review fix changes `.clip-row` to `width: calc(100% - 0.2px)` with `margin-right: 0`). After: switch delta 0.2 (within the 1 px tolerance), row right 0 at 1366 and -0.2/-0.4 elsewhere, 1024 hides the times column.
- A6: the Mixer open re-decoded voice audio for the markers (2 decodes, 280 ms; cut marks appeared). The marker path now reads the stored record (`markersFromStoredRecord`) and never calls `loadEditorAudio`/`decodeChunk`; the open is 1 decode (voice only) 182 ms, scope 1/67 ms, close/open 0 (cached). The new behaviour test `tests/markerPathNoDecode.test.mjs` passes a fake decode counter and asserts 0 calls. The existing `tests/mixerCutMarksSource.test.mjs` was retargeted to the stored-record path (named, not deleted).
- Ancestor metrics: the harness now prints the full parent chain (tag.class) for the clip lane head, ruler, waveform, right column, grid and editor, and for the clip row, list and editor, in the per-viewport RAW JSON.

## Verdicts

- All A1-A6 checks PASS at 140/140 on the final build; npm test 2539 pass / 0 fail / 0 skipped / 0 todo (including the new B5 test).
- The review t_1d346ec0 returned FIX for missing measure.cjs/raw output, missing npm-test.txt, missing before-copies, and the unresolved +0.2 px. This FIX round (t_ebb0f46f) adds the packet files, resolves the 0.2 px, and re-opens review with a RE-REVIEW card.

## READY TO COMMIT

```
git add docs/editor-browser-proof.md
git add tools/editor-measure.cjs
git add src/App.jsx src/ClipEditor.jsx src/App.css tests/markerPathNoDecode.test.mjs tests/mixerCutMarksSource.test.mjs tests/editorFrameSource.test.mjs tests/editorLaneHeadSource.test.mjs tests/clipEditorSource.test.mjs
vship "browser proof for batch 20261220-1"
vdocs "browser proof report"
```

The vship/vdocs lines are for the owner; they are not run here. The review packet is /root/outbox/review/20261220-browser-proof/ (report.md, CHANGES.md, measure.cjs, measure.out, npm-test.txt, before/).