# Mixer handoff

## Status (2026-12-09)
- Timeline = longest non-looping lane capped at 660 s, computed from committed values only (voice, music end, sfx ends); plan.durationSec drives engine end; export pads voice with zeros after the 600 s voice limit (limit applies to real voice only); sfx bus uses padded length.
- Rule: the view is always built from the mix length in samples (mixSamples = Math.round(mixSec * voiceInfo.rate)); clipView totals are samples, never seconds or the voice length alone.
- Drag-out crop rule: music and effect blocks never go left of lane start from a drag; left overshoot becomes trimStart; left trim handle restores crop (offsetMin 0 in trimDragLeft); music and effect blocks use edgeCropMove (offset+trimStart written together in ONE commit).
- Engine: load accepts optional durationSec; play/seek/getPosition clamp to plan.durationSec when it exceeds voice buffer; voice source simply ends at its buffer end.
- Export: renderMix accepts optional totalSec; pads voice with padToSeconds after 600 s voice limit check; sfx bus length = padded length.
- SFX lane: two fixed rows (70px each), divider line, no vertical scroll; fitMove refuses a third overlapping row with exact message; end-to-end multi-drop via placeEffects; fade triangles copied from music markup; crop handles on every block >24px screen width.
- Middle-mouse pan: lanes wrap gets onPointerDownCapture for button 1; separate midPanRef; onMouseDown/onAuxClick preventDefault for button 1; no block/handle/trim/fade handler runs for button 1; at full view pan does nothing.
- Pure helpers: mixTimeline.js (mixSeconds, clipEndSec, padToSeconds), mixEdgeCrop.js (edgeCropMove with round3), mixSfxLane.js extended (SFX_MAX_ROWS=2, rowsNeeded, placeEffects, fitMove).
- Stale "Music starts after the end of this voice" warning removed completely; .mixer-warning gets user-select: none.
- New pure modules: src/mixTimeline.js, src/mixEdgeCrop.js; src/mixSfxLane.js extended.

## Decisions
- Timeline uses mixSec (longest lane capped at 660s) not voice length.
- Plan.durationSec optional override; when larger than voice buffer, engine runs to plan.durationSec.
- Export pads voice AFTER 600s limit check; limit applies to real voice only.
- Music/effects drag uses edgeCropMove (trimStart grows on left overshoot); trimDragLeft offsetMin=0.
- SFX: two fixed rows, divider, no vertical scroll; placeEffects for end-to-end multi-drop; fitMove refuses third row.
- Middle-mouse pan on lanes wrap with onPointerDownCapture; separate midPanRef; no block handlers see button 1.
- Stale musicWarning text removed; .mixer-warning user-select:none.

## Next
- Owner live test: music/effects drag-out crop, middle-mouse pan, fade triangles, crop handles, Download mix length, ruler/pan to end.
- Decide open items, then live lag measurement before chunk-row memoization.