# Handoff

Date: 2026-12-23 | Version: 0.2.371-beta (package.json matches CHANGELOG first entry; this batch is docs-only, no bump) | Backup counter: 1 (docs/backup-log.md)

## What was done

- 20261223-3 (docs-only, 0.2.371-beta): rewrote docs/mixer-lanes-plan.md (143 lines) from the code. The nine decisions replace the seven open questions of the 20261223-2 plan: six equal tracks 1-6 with volume/mute and no solo; per-clip loop and duck, both off for new clips; multi-select move/duplicate/delete only, trim/fade/duck/loop on one clip; one clip toolbar on the last pressed clip showing its name; 2 s max overlap per track with one equal-power crossfade used by preview and export and stored fades unchanged; refusal with a visible reason for a longer overlap, three clips at one moment or containment, and a group move that would cause it moves nothing; a looping clip plays to the mix end and occupies its track; one file limit of 30 MB/600 s, 24 clips, 900 s decoded total, no separate music/effect limits; saved mixes store every clip's file. The plan has the exact clip and track shapes with ranges and defaults, a 19-row table mapping every v1 saved/session field to its new place or "dropped" with the reason, the v2 files section and the old-v1 effect warning, five stages (4 split into 4a/4b with the reason), the per-stage files/NEW exports/deletions/tests/must-not-change/live check, the code quality gate, and seven risks with one open question (the crossfade edge, with a recommendation to reject a placement that would cut a fade-out).
- docs/handoff.md rewritten here; docs/batch.md Status line set to DONE 0.2.371-beta 2026-12-23 (batch mode step 11).
- No code, test, CSS or config file changed; no version bump, CHANGELOG line or counter increment.

## Verified here

- This batch is docs-only, so no npm test was run by design (the batch rule: a docs-only batch has no final test). The last full run recorded before it was 2670 pass / 0 fail / 11 suites (previous handoff); this batch claims no fresh test result.
- docs/mixer-lanes-plan.md is 143 lines (under the batch's 150-line cap); this file is 38 lines (under its 80-line cap; wc -l below).
- The previous turn recorded a clean Vite build and App.jsx duplicate check; no .jsx/.css changed here.

## Owner must test live

Open from 0.2.371-beta: (1) the three tools at the bottom of the lane column, one row below the VOICE header, and the 35.5px gap at 1600x900 and 1366x768; (2) the clip length flush to the lane's right edge at narrow widths; (3) Select all on a one-clip file - count, label and toggle do not move, the count reads n/N without the duration, and a multi-clip file with double-digit counts fits the 88px width; (4) the previous live list: loop highlight, X marker delete, Select all round button, clip length teal.

From this batch's plan, when the implementation batch runs: stage 1 none visible; stage 2 play/export a music+effects mix and compare duration/loudness; stage 3 open an old saved mix with music and effects and confirm every offset/trim/fade/loop/duck/gain plus the exact "choose again" warning for old effect files; stage 4a six rows, drag across tracks, per-track limits, no overflow at 1600x900 and 1366x768; stage 4b toolbar shows the last clip name, >2 s/three-way/containment refusals, a refusing group move moves nothing, crossfade export matches preview; stage 5 full Mixer pass with an old v1 and a new v2 save.

## Known bugs

- None new. The known-bug list in docs/mixer-bugs.md is unchanged; nothing here adds to it.

## Open decisions

One question is still open: the crossfade edge in docs/mixer-lanes-plan.md section 7.6 - if the first clip's stored fade-out is longer than the overlap and it extends past the later clip, its tail after the overlap would be silent. Recommendation: reject that placement in stage 1 with "Overlap would cut the fade-out of <name>" until the owner chooses otherwise. Every other decision is binding; there are no other open questions.

## Next steps

1. Owner runs vdocs "Mixer six track plan revised" (commits the two docs and the batch Status line; vship is not needed, nothing to ship).
2. Owner answers the one open question or accepts the recommendation; the implementation batch starts at stage 1 only then.
3. Then handoff this file to the next session.

## Files not yet committed

- docs/mixer-lanes-plan.md (rewritten), docs/handoff.md (rewritten), docs/batch.md (Status line only). All are under docs/, so vdocs takes them; vship is not needed.