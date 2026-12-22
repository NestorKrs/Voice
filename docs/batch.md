Batch ID: 20261222-3
Status: DONE 0.2.368-beta 2026-12-22

Fix: the Mixer range handles cannot be dragged. Then small cleanup. Two tasks in order, then bookkeeping. Every decision is made below. Do not ask. Halt on the first failure.
Start: version 0.2.367-beta, npm test 2668 pass, 0 fail, lint 7 warnings.

## Task 1: range handles (files: src/App.css, tests/mixerRangeHandleHitSource.test.mjs new)
Proven cause (reproduced in Chromium): the Mixer ruler has class "mixer-ruler edit-ruler", and the clip editor's `.edit-ruler` rule sets `pointer-events: none`, so the handles get no pointer events. Do not diagnose again.
1. Directly ABOVE the line starting `.edit-ruler-playhead {` add exactly:
.edit-ruler.mixer-ruler { pointer-events: auto; }
2. Directly BELOW the line starting `.mixer-range-handle {` add exactly:
.mixer-range-handle::before { content: ''; position: absolute; top: -14px; bottom: 0; left: -3px; right: -3px; }
3. Change neither the `.edit-ruler` rule nor the `.mixer-range-handle` rule: existing tests pin both.
4. New test reads src/App.css as text and asserts both new lines, and that `.edit-ruler.mixer-ruler` comes after `.edit-ruler {`.

## Task 2: cleanup
1. CHANGELOG.md: 0.2.365-beta and 0.2.366-beta each have two "## " headings. Keep one heading per version and move both entries' "- " lines under it. Delete no text. Newest first.
2. src/LaneHeader.jsx: `(volumeMax || 1) ? volume / volumeMax : 0` becomes `volume / (volumeMax || 1)`.
3. Remove the unused `onClose` from the ModelsPanel parameter list, unused `selectedVoice` from the MixerPanel parameter list, and the unused `const sfxRows` line (drop the packRows import only if nothing else uses it). Leave App.jsx's props as they are.
4. Do NOT touch the three hook warnings (ModelsPanel effects, App.jsx effect).

## Bookkeeping (once)
npm test (all pass), one PATCH bump to 0.2.368-beta, one CHANGELOG entry, backup counter +1, update docs/handoff.md and docs/refactor-handoff.md.
Owner tests live: in the Mixer, set a range with I and O, drag both handles; click and Shift+drag on the ruler; lint shows 3 warnings.
