# Handoff

Date: 2026-12-23 | Version: 0.2.371-beta (package.json matches CHANGELOG first entry; this batch is docs-only, no bump) | Backup counter: 1 (docs/backup-log.md)

## What was done
- 20261223-2 (docs-only, 0.2.371-beta): wrote docs/mixer-lanes-inventory.md (89 lines) and docs/mixer-lanes-plan.md (60 lines) from the code. The inventory compares SFX and MUSIC (data shape, adding files, trim, fades, loop, ducking, volume, overlaps and rows, size and length limits with values, snap, box select, multi-edit, keyboard keys, undo/redo, preview, export, saved mixes) and lists the state/refs/effects/handlers per lane, the pure modules and who imports them, and the source-text tests that pin lane code. The plan gives the one-item data model, how every saved mix and session migrates without moving audio, one plan for preview and export, the module layout, six stages (files, deletions, tests, line change, live check), the per-stage quality gate, risks and seven open questions. No code, test, CSS or config file changed; no version bump, CHANGELOG line or counter increment.
- The 0.2.371-beta clip editor UI follow-up entry stays as written; the 0.2.370-beta entry stays in CHANGELOG.md and docs/clip-editor-handoff.md.

## Verified here
- This batch is read-only docs work, so no npm test was run by design (the batch rule: a read-only task runs no tests). The last full run before it was 2670 pass / 0 fail / 11 suites, and no code changed since, so that result still describes the tree.
- Vite build clean and the App.jsx duplicate check clean from the previous turn; no .jsx/.css changed here.
- docs/mixer-lanes-inventory.md 89 lines, docs/mixer-lanes-plan.md 60 lines, both under the batch's 100-line caps; this file is under its 80-line cap (wc -l below).

## Owner must test live
1. The three tools sit at the bottom of the lane column, one row below the VOICE header; check the 35.5px gap at 1600x900 and 1366x768.
2. The clip length is flush to the lane's right edge with no gap; check narrow widths.
3. Select all on a one-clip file: the count, label and toggle do not move; the count reads n/N without the duration. Check a multi-clip file with double-digit counts for the 88px width.
4. The previous live list: loop highlight, X marker delete, Select all round button, clip length teal.
5. For the next implementation batch: open a saved mix that has music and effects and confirm the migration keeps every offset, trim, fade, loop, duck and gain (docs/mixer-lanes-plan.md §2).

## Known bugs
- None new. The known-bug list in docs/mixer-bugs.md is unchanged; nothing here adds to it.

## Open decisions
Waiting for the owner, full text in docs/mixer-lanes-plan.md §8: (1) ducking per clip or per track; (2) looping per item, per track or a fixed count; (3) overlaps on one track (allow and sum vs reject vs cap); (4) track mute/solo/volume versus per-clip gain; (5) limits (global 16/120, per-track 16/120 plus global 96/600, or per-track 8/60 plus global 600); (6) what "adjust together" does when selected values differ; (7) where effect files live in a saved mix. Each question in the plan carries options, a recommendation and the stages that depend on it.

## Next steps
1. Owner runs vdocs "Mixer six track lane inventory and plan" (commits the three docs; vship is not needed, nothing to ship).
2. Owner answers plan §8 q1-q7; the implementation batch starts at stage 1 only after those answers.
3. Then handoff this file to the next session.

## Files not yet committed
- docs/mixer-lanes-inventory.md (new), docs/mixer-lanes-plan.md (new), docs/handoff.md (rewritten), docs/batch.md (Status line only). All are under docs/, so vdocs takes them; vship is not needed.