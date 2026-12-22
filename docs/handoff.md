# Handoff — voice 0.2.363-beta: batch 20261222-1

Date: 2026-12-22
Version: 0.2.363-beta. Counter 2 (bookkeeping).
Scope: batch 20261222-1 (six tasks). No speechClient, scheduler, audioCache, playerEngine, mix engine or mix render changes.

## What was done
- Task 1: docs/parts-lanes-diagnosis.md (read-only, 90 lines): the three Part render sites, the Clip editor info-line numerator/denominator, the sentence-cut total, and the SFX 66 vs 70 / music strips heights. DONE.
- Task 2: one Part row everywhere through src/scopeParts.js (partOptions/preferredPart) and src/ChunkStrip.jsx; states, active scroll, hover "Part N", and the wheel. The wheel direction was fixed (down/right scrolls right; the old -= clamped a downward wheel to 0). DONE.
- Task 3: removed the "All"/joined scope from the Clip editor and Mixer (downloads elsewhere join); open on Part 1/first ready (preferredPart); the Mixer part row sits at the bottom above the audio library and opening the library pushes it up; the info line uses the real part total; the sentence cut counts every sentence end and cuts only at pauses. DONE.
- Task 4: the Clip editor Voice lane header uses the shared LaneHeader (label/mute/volume/tools); Download/SRT stay in the panel head; time stays under; mute restores. DONE.
- Task 5: Mixer lanes from one CSS variable --mixer-lane-h; SFX exactly two half-lane rows (pure src/mixSfxRows.js, measured by ResizeObserver); the music clip fills the full lane with name/length inside and handles over it; the empty hint is absolute and centred; the 22px fade strip and wave box are gone; the wheel direction is fixed. DONE.
- Task 6: this handoff, the clip-editor handoff task log, docs/lessons.md, and the version/CHANGELOG/backup bump. DONE.

Skipped: none. Halted: none.

## Verified
- npm test: 2633 pass, 0 fail (final run after the bookkeeping; 2626 before the Task 5 work plus 7 new tests).
- Build to /tmp/dist-check clean.
- Browser with a mocked speech route, 1600x1000: lanes 123/123/123; SFX blocks 60.5 + 60.5 filling the 121px content; music block 121 full lane with the name top-left, length bottom-right, trim/fade inside; empty text centred; Part 6 selected; wheel scrollLeft 120 with pageY 0; opening the library moves the part row from y 858 to 733 (library 796-921, no cover); VOICE header mute disables and restores the volume. No page errors.
- Final browser measure: /root/outbox/review/20261222-1/measure.cjs.

## Not verified — owner must test live
- The real 56-part voice and "Part 6 of 56" (the browser used a mocked 30-part voice; the format and selection are verified).
- Sentence cut on real text with more than one sentence and no split word (unit tests cover sentenceCuts; live check pending).
- The Mixer voice header tools row and the "both volume sliders" wording (the Clip editor header has the tools; the Mixer voice header has mute and one volume slider).
- The 4-lane video layout and other viewport heights (measured 3-lane at 1600x1000 on the 123px minimum; the CSS formula is the single variable).
- The owner's vship/build/live app on the P75 (final gate).

## Owner live-test list
1. Script, Clip editor, Mixer: one row of "Part N" buttons; the wheel scrolls it; the page stays still.
2. Press Narrate on long text: not generated, generating, ready and active parts are easy to tell apart and change live.
3. Clip editor and Mixer open on Part 1 (or the first ready one); no "All"; no "too long" message.
4. Open the Mixer audio library: the Part row moves up and stays usable.
5. Info line shows the right total; sentence cut reports more than 1 sentence; no word is split.
6. Voice lane header has mute, volume and tools; both volume sliders move together; mute restores.
7. Mixer: two SFX rows fit; music fills its lane like voice; trim, fade and drag still work.
8. Hovering a part shows only "Part N".

## Known bugs
- None new. Fixed: the shared row wheel inverted the direction (a downward wheel was clamped to 0); the empty-lane hint was position: relative and sat at the top, now absolute and centred.

## Open decisions
- None.

## Next steps
- Owner reviews the diff, runs vship ("0.2.363-beta: <message>"), which runs lint, build and tests, then commits. Review card for Luna: t_bcf7a2b7.
- Review packet: /root/outbox/review/20261222-1/ (before/ is the pre-batch snapshot; measure.cjs is the final browser measure).