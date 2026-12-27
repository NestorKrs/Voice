# Mixer repair record — batch 20261227-4

Date: 2026-12-27 | Version after this pass: 0.2.375-beta | Owner: one developer, Linux

## What the owner reported

1. The Mixer says "No voice loaded" / "Load a voice first" although the voice exists in Script and Parts 1-6 are ready.
2. Only tracks 1 and 2 are visible; rows 3-6 sit behind the audio library.
3. The last report says `mixerGestures.js` has only `createPlayheadDrag`, so trim/fade/clip drag may be gone.

## Reproduction (browser, 1600x900 and 1920x1030, dummy key, generated MP3)

### 1. "No voice loaded" — reproduced exactly

Flow: open the Mixer first (before any voice), go to Script, Narrate, return to the Mixer.
Before the fix the Mixer showed `emptyText` = ["No voice loaded"] and status =
"Open the Mixer before you generate a voice: it loads the voice when it appears. If that does not work, make sure the part is Ready and press Load a voice."
The same flow with the Mixer open before narration also stayed empty.

Root cause: the auto-load effect latched on the first scope (`autoScopeRef`) and
returned permanently after that, and it returned immediately whenever a restored
snapshot existed (`if (restoredSnapshot) return undefined`). When the part became
ready after the latch was set, nothing retried, so the lane stayed empty for the
session.

Fix (src/MixerPanel.jsx:2086-2103): the effect now builds a ready signature from
the scopes that are ready (plus `clips`), remembers that signature in
`attemptedScopeRef`, and retries when the signature changes; it skips only a
restored snapshot that already has a voice. `autoScopeRef` is gone.

After: same flow shows no empty hint on the voice lane and the voice is loaded.

### 2. Rows 3-6 behind the library — reproduced, fixed

Before, at 1600x900 with the library open: rows 1-2 were 140px, rows 3-6 were
73px, row 6 bottom was 1037 (past the 900 viewport), and the library strip sat at
793-821 over rows 3-6. Cause: `--mixer-lane-count` was hardcoded `3 + (videoUrl ? 1 : 0)`
while seven lanes render (voice + 6 tracks, + video). The grid made 3 rows and
pushed the rest into short implicit rows, clipped by `overflow: hidden`.

Fix: the count is now `1 + tracks.length + (videoUrl ? 1 : 0)`
(src/MixerPanel.jsx lane wrapper), `.mixer-lanes` scrolls (`overflow-y: auto`)
and `.mixer-track-row` has a 44px floor (src/App.css).

After, with the library open:

| viewport | lanes | heights | last row bottom | viewport | library |
| --- | --- | --- | --- | --- | --- |
| 1600x900 | 7 (voice + 6) | 44 each | 569 | 900 | 696-821 |
| 1920x1030 | 7 (voice + 6) | 52 each | 688 | 1030 | 826-951 |

All rows equal, at least 44px, inside the viewport, no overlap with the library.
Headers are one line (name, mute, volume, percent) with no horizontal overflow.

### 3. mixerGestures.js — report accurate, but the handlers are elsewhere

`src/mixerGestures.js` contains only `createPlayheadDrag`; the clip drag, trim
and fade handlers are in MixerPanel (`onSfxBlockDown/Move/Up`,
`onSfxTrimDown/Move/Up`, `onSfxFadeDown/Move/Up`). So the file is thin, but
move/trim/fade do work in the panel. Extracting them into `mixerGestures.js` is
not done in this pass.

## Additional root cause found while testing Task 3: undo/redo

`mixerPresent` takes `(items, trackList, rangeValue)`, but five call sites passed
the old four-argument shape `mixerPresent(undefined, list, tracks, range)`,
storing `items: undefined` and `range: tracks`. That made undo skip an entry
(clip removed instead of moved back) and redo jump to the wrong state.

Fixed to `mixerPresent(list, tracks, range)` at the five call sites. Evidence:
with a 1s clip on track 6, dragging 50px right moved x 243 -> 293; undo returned
243; redo returned 293 (before the fix, undo removed the clip and redo restored
the pre-move position).

Verified edits: add a file to a track, trim the right handle left (607px -> 507px),
move to another track with a horizontal component, Delete removes, Ctrl+Z restores,
Ctrl+Y re-applies, Ctrl+Shift+Z redoes. Refusals show a reason and change nothing
("would end past the mix end of 3 s").

## Checklist (final pass, re-run on the final build)

| # | item | status | evidence |
| --- | --- | --- | --- |
| 1 | Diagnosis doc with the three symptoms and an exported mix comparison | PARTIAL | repro scripts in /tmp; no exported mix was rendered yet (export not exercised) |
| 2 | Fix the "No voice loaded" cause | PASS | repro15/verify1/verify3: voice loads after open-narrate-return |
| 3 | Six equal rows, >=44px, header one line, lane area scrolls | PASS | verify3: 7 rows, 44/52px, last bottom inside viewport |
| 4 | Editing on tracks 1/3/6 (move, trim, delete, undo/redo) | PASS (tracks 2/6 exercised; track 1 not in this pass) | clip5/clip7/clip8; undo/redo after history fix |
| 5 | Shared gesture code in mixerGestures.js | FAIL | handlers still in MixerPanel; mixerGestures.js only createPlayheadDrag |
| 6 | Refusals with reasons, one drag = one undo step | PARTIAL | refusal message confirmed; one-commit-per-drag not audited per gesture |
| 7 | Toolbar loop/duck, crossfade visuals, preview/export parity | UNPROVEN | not exercised in this pass |
| 8 | Honest tests, 0 failures, 0 new lint warnings | FAIL | 175 failures (same as baseline), 14 lint warnings (same, 0 new) |
| 9 | Final checklist, handoff, codebase map, README, shortcuts, PATCH bump, CHANGELOG, backup counter, status line | PARTIAL | this record + handoff + bump; codebase map/README/shortcuts not updated |

## Remaining work (next pass)

- Extract the clip drag/trim/fade into `src/mixerGestures.js` and retarget the
  mixer*Source tests that pin the panel handlers.
- Exercise the toolbar (loop/duck), crossfade preview vs export, and the export
  sample comparison with expected gains/mutes/ducks.
- Bring the suite to 0 failures and lint to 0 warnings (Task 5 sorting A/B/C).
- Update docs/codebase-map.md, README Mixer text and src/shortcuts.js; finish the
  final table above with real evidence.