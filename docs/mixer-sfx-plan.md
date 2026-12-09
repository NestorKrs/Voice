# Mixer SFX plan

## Status (2026-12-09)
- Two rows maximum (SFX_MAX_ROWS = 2), each 70px, divider line at 70px; no vertical scroll (overflow: hidden on lane, fixed 140px content height).
- End-to-end placement: applyEffectFiles calls placeEffects with startSec = playhead position, durationSec = mixSec; multiple drops placed side-by-side in file order; clips that would need a third row move right to first free place.
- fitMove refuses a third overlapping row: moving a record that would exceed 2 rows returns { ok: false, offsetSec: currentOffset } with exact message "Only 2 effect rows fit. Move it to a free place."; danger preview colour shown during drag.
- Fade triangles: each effect block draws two thin SVG ramps copied from music block (filled triangles with 1px accent line on hypotenuse); fade-in at left top, fade-out at right top; widths from fade seconds over block width; fade handles sit on ramp ends; live ms label stays.
- Crop handles: 8px trim handles render on every effect block wider than 24px on screen (not only selected); sit above fade handles in z-order along left/right 8px strips; fade handles on top edge never overlap trim strips (8px inset).
- Drag-out crop: effect block drag uses edgeCropMove + fitMove; left overshoot becomes trimStart; commitSfxRecord writes both offsetSec and trimStartSec in one call; trimDragLeft gets offsetMin 0.
- New pure helpers in src/mixSfxLane.js: SFX_MAX_ROWS=2, rowsNeeded(records, durationSec), placeEffects({records, clips, startSec, durationSec}), fitMove({records, id, offsetSec, durationSec}).
- Hint (0.2.226-beta): static DOM line CLICK OR DROP FILES HERE TO ADD SOUND EFFECTS in the lane content box after the divider; var(--accent), aria-hidden, pointer-events none, z-index 5. Always visible (blocks drawn under it).
- Folder drops: in-app drags from the tree panel (0.2.227-beta) use application/x-voice-browser + handles in the shared dragRef, with a name ghost (setDragImage) and dragend clearing dragRef; onSfxDrop resolves handles with getFile() then calls the same applyEffectFiles as OS drops (placeEffects unchanged, second-row timing untested live).
- New pure helper module src/mixBrowse.js: isAudioName, sortEntries, filterEntries, capEntries, toggleSelection (AUDIO_EXTENSIONS reuses MUSIC_EXTENSIONS).

## Pure helpers
- mixTimeline.js: mixSeconds({voiceSec, musicEndSec, sfxEndsSec}) → min(660, max(voiceSec, musicEndSec, ...sfxEndsSec)) ignoring non-finite; clipEndSec({offsetSec, trimmedSec, loop}) → offset+trimmed for non-looping, 0 for looping; padToSeconds(samples, rate, totalSec) → new Float32Array padded with zeros (or copy if not larger).
- mixEdgeCrop.js: edgeCropMove({offset0, trimStart0, trimEnd0, dSec, minTrim}) → {offsetSec, trimStartSec} with round3; total>=0 keeps trimStart, total<0 sets offset=0 and trimStart=min(round3(trimStart0-total), trimEnd0-minTrim) (never below trimStart0).

## Next
- Owner live test: two rows with divider, end-to-end drop, fade triangles, crop handles on every block >24px, drag-out crop, fitMove refusal message, middle-mouse pan; hint click-through; folder-panel drags onto the lane side by side.