Batch ID: 20261223-3
Status: DONE 0.2.371-beta 2026-12-23

Revise the six-track Mixer plan. Docs only. Two tasks, in order. Halt on the first failure; Task 2 still runs.

Read AGENTS.md, docs/handoff.md, docs/mixer-lanes-inventory.md, docs/mixer-lanes-plan.md and this whole file first. Then read in full: src/mixSaveModel.js, src/mixSession.js, src/mixPlan.js, src/mixSfx.js, src/mixSfxLane.js, src/mixSfxPlan.js, src/mixSfxRender.js, src/mixCore.js, src/mixEngine.js, and in src/MixerPanel.jsx buildSavedRecord and applySavedMix. Trust the code over any doc. Do not ask.

RULES
- Change no code, test, CSS or config file. No version bump, CHANGELOG line or counter change.
- Name the file and function for every claim about current behaviour. No proof: write UNPROVEN.
- If a decision below cannot work with the code, halt and show why. Do not change the decision.

## Task 1: rewrite docs/mixer-lanes-plan.md (max 150 lines)

DECIDED (these replace the open questions)
- Six equal tracks. Each track has volume and mute. No solo.
- Each clip has its own duck and loop settings, both off for new clips.
- With several clips selected, only move, duplicate and delete act on all. Trim, fade, duck and loop act on one clip.
- Clip duck and loop are controlled from one small clip toolbar that acts on the last pressed clip and shows its name.
- Two clips on one track may overlap by at most 2 s. The overlap is an equal-power crossfade, built by one function that preview and export both use. It replaces the first clip's fade-out and the second's fade-in while they overlap; stored fade values do not change.
- A longer overlap, three clips at one moment, or one clip inside another is refused with a visible reason. A group move that would cause this moves nothing.
- A looping clip plays to the mix end and occupies its track until then.
- One limit for every file: 30 MB and 600 s. At most 24 clips and 900 s of decoded audio in total. No separate music and effect limits.
- Saved mixes store every clip's file.

MIGRATION (old saved mixes and sessions)
- Music goes to track 1. Its volume becomes track 1 volume; its duck and loop become the clip's settings.
- Effects go to tracks 2 and 3, following today's two rows (packRows). The effects lane volume becomes the volume of both tracks; the lane duck switch becomes each effect clip's duck.
- Offsets, trims, fades and clip gain stay as they are. Nothing may overlap or move.
- Old saves stay readable permanently. Raise SAVE_VERSION. Say exactly what happens to effects in old saves, whose files were never stored: keep today's "choose again" warning unless the code shows better.

STAGES (one batch each; the app must work fully and save/reload without loss after each)
1. Pure modules and tests: clip model, track settings, overlap rules, crossfade, migration. Nothing wired.
2. Engine and export take clips and tracks. MixerPanel converts its current state through one temporary adapter. Output unchanged.
3. State, session and save format change together. Still two lanes: track 1 is shown as music, tracks 2 and 3 as effects. Remove the adapter.
4. Six-track lane, shared gestures, track headers, clip toolbar, crossfades.
5. Delete old modules, state, CSS and tests of removed code.
Split any stage that is too big for one batch, and say why.

For each stage give: files touched, NEW exports with signatures, what is deleted, tests with concrete cases, what must not change, and a live check.

Also include:
- The exact data shape for clips and tracks, with every field, range and default.
- A table mapping every old saved field and session field to its new place, or "dropped" with the reason.
- The code quality gate: one source of truth per rule; no duplicated music and effect code; nothing unused; no move mixed with a behaviour change; MixerPanel.jsx never grows.
- Remaining risks, and any question still open with your recommendation.

## Task 2: docs/handoff.md [ALWAYS] (max 80 lines)
Record this batch and the decisions. Keep open live checks and known bugs.

Set the Status line. Write Patch: NOT RUN. No review card.
End with: vship nothing to ship, and vdocs "Mixer six track plan revised".
