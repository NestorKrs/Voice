# Handoff

Date: 2026-12-30 | Version: 0.2.400-beta | Backup counter: 3

## What was done
- The Mixer has four tracks (1-4) for new clips: TRACK_COUNT is 4 in src/mixClips.js, the default track list in MixerPanel.jsx starts at 4, and addClip/updateClip/moveClips/duplicateClips/validatePlacement cap a new clip at 4. The audio library picks only 1-4.
- Old saved mixes are not rewritten or repaired. A restored mix keeps its saved tracks array (including lanes 5-6) and clips. Lanes 5-6 render, play, export and push only while a clip is on them; when that clip is deleted or moved to 1-4, the lane disappears. Nothing new can be added to a saved lane 5-6.
- 0.2.398 (already in CHANGELOG): the Mixer adds every audio-library or lane-drop file with placeClip across tracks 1-4, one file at a time; a dropped lane is tried first, then the others. A decoded file keeps its source id and buffer, so reusing it counts one audio and decodes once. All four full to the timeline end shows "All 4 tracks are full to the end of the voice." and adds nothing.
- 0.2.399 (concurrent, already in CHANGELOG): a repeated file in one multi-file add reuses the first decoded item's source id and audio instead of decoding it again, so the batch is decoded and counted once; the batch preparation is a pure module with a regression test for [sameFile, sameFile].
- 0.2.400: the Mixer head has two icons on both push buttons. Push to Blender is the send icon then the Blender logo. Push tracks is the list-lines icon then the Blender logo and keeps its pre-fix visible label after the icons, with no aria-label (review rejected removing the label and adding aria-label). The logo is src/blender/BlenderIcon.jsx (the brand path at 18x15, currentColor, aria-hidden). The Clip editor per-clip push still renders one icon. The <=480px gap rule from the text version was removed; with the label back the 390px head fit needs a live check (see Not verified).

## Why
The owner asked for the Blender brand next to the existing push actions, second in the button, and the same pair on Push tracks with the list lines first. A later review rejected removing the Push tracks label and adding an aria-label, so the button keeps its pre-fix visible label and no aria-label; the icons and the Blender logo stay. The logo is a component so both buttons share one path and no SVG markup is duplicated; the Clip editor is untouched because its 28px icon button cannot hold two 18px icons. The 0.2.398/0.2.399 add paths are kept.

## Change summary
- Version: 0.2.399-beta -> 0.2.400-beta (one PATCH bump for the Mixer head icons; the 0.2.399 duplicate was merged into one entry with the batch-fix and head lines).
- Files: src/blender/BlenderIcon.jsx (new), src/blender/PushButton.jsx (showBlenderIcon prop and data-push-icons), src/MixerPanel.jsx (import, prop, Push tracks back to its pre-fix visible label with no aria-label), src/App.css (flex rule; the temporary 480px gap rule was removed), tests/mixerBlenderIconsSource.test.mjs (new, retargeted from icon-only to the pre-fix label), package.json, CHANGELOG.md (0.2.400 entry; 0.2.399 duplicate merged), docs/backup-log.md (0.2.400 row), docs/handoff.md. The 0.2.398/0.2.399 concurrent files are in the working tree and CHANGELOG; this session did not edit them.

## Verified here
- Build to /tmp passes (162 modules, 446ms, index 621.99 kB).
- Full npm test after bookkeeping: the final gate; the report pastes the raw summary (2720 pass, 0 fail, 11 suites).
- Browser: the 0.2.400 icon-only proof (297 px head group, no visible text on Push tracks) is superseded by the review revert. The final state was checked by the retargeted source test and the full suite (2720 pass / 0 fail / 11 suites); the 390 px head width with the restored label was not measured, so the owner must check it live.
- The temporary <=480px gap rule is gone; whether the restored label needs a narrow-screen adjustment was not measured here (see Not verified).

## Owner must test live
- Open the Mixer and check both push buttons show the two icons in the stated order; Push to Blender is icon-only, and Push tracks keeps its visible label after the icons with no aria-label (and no hover-only text).
- Click Push to Blender and Push tracks with the Blender bridge running; the icons do not change the send behavior.
- Check the Clip editor per-clip push still shows one icon.
- On a phone <=480px, check the four head buttons fit without overlapping the panel edge with Push tracks back on its visible label (the icon-only fit proof does not cover the label width).
- Add the same file several times and fill all four lanes (the 0.2.398/0.2.399 checks).

## Known bugs
- None new. A clip left on a saved lane 5-6 still cannot be trimmed, offset-adjusted or dragged within that lane, because the four-track placement rule rejects any change that keeps a 5/6 track; it can be deleted or moved to 1-4.
- The music clip keeps sourceId 'music', so a file used as both music and an SFX is counted twice; replacing the music cannot retarget the SFX. The same SFX file reused any number of times counts once.

## Open decisions
- None.

## Next steps
1. Owner commits 0.2.400: vship "Mixer head: Blender logo, Push tracks label restored" (src, tests, package.json, CHANGELOG.md, docs/backup-log.md) then vdocs "Mixer head label restore handoff refresh" (docs/handoff.md).
2. Owner tests the live Mixer head (both icons, Push tracks label/no aria-label), the Clip editor per-clip push and the <=480px header with the label, then the 0.2.398/0.2.399 add checks.
3. Then the clip editor icon work.

## Files not yet committed
- src/blender/BlenderIcon.jsx (new), src/blender/PushButton.jsx, src/MixerPanel.jsx, src/App.css, tests/mixerBlenderIconsSource.test.mjs (new, retargeted to the pre-fix label), package.json, CHANGELOG.md (0.2.400 entry; 0.2.399 duplicate merged), docs/backup-log.md (0.2.400 row), docs/handoff.md. None committed by this session; the owner commits from the P75. The 0.2.398/0.2.399 concurrent files are in the working tree and CHANGELOG; this session did not edit them.