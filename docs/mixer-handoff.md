# Mixer handoff

## Status (2026-12-09)
- 0.2.240-beta undo of the 0.2.238 music box-select skip and the SFX limit warning: code edits in src/MixerPanel.jsx but NOT tested live; drag, box-select and the limit message are unproven here.
- 0.2.237-beta (2026-12-10): box select v3 — the portal box is a 14% accent wash with a visible accent border, selected SFX/music blocks get a 2px coral inset ring at z-index 2 (no outline), Alt+drag duplicates the selection with dashed coral ghosts and one history push, a selected block drag moves all selected effects together in one push with the two-row refusal; pure duplicateRecords/groupMoveDelta in src/mixSfxLane.js; tests/mixSfxLane.test.mjs and tests/mixerBoxSelectSource.test.mjs extended. Pointer/layout/Alt-on-window-manager unproven here.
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
- Range (0.2.226-beta): seconds in src/mixRange.js; band drawn with secToX(view width), lane tint: slight faded teal wash with faded coral dashed edges since 0.2.232-beta (opaque fill hid the waveforms before), range edits are in the shared undo history; I/O/Alt+X keys, Ctrl+I/O and Ctrl+handle-drag snap to the quietest voice spot, Zoom button fits the view to the range; Shift+drag ruler; handles; Loop in the RAF loop via loopTarget; ranged Download slices after renderMix. No range = identical export.
- SFX hint: static DOM line inside the lane content box (not canvas, not state), pointer-events none, z-index 5; clicks and hit-tests are untouched.
- Folder panel (0.2.227-beta): src/MixerBrowser.jsx is a real tree (src/mixBrowseTree.js pure model: nodeId, parentOf, toggleExpanded, flattenRows, keyAction; rows carry depth and chevrons; keyboard arrows/Home/End/Space) in a 300px full-height column (.mixer-body stretch; width changes pixels only, view never recomputed; browserOpen stays in both draw deps); filter searches opened folders only; drag ghost via setDragImage and dragend clears dragRef; read-only (read permission only, no fetch, no writes).
- Remembered folder (0.2.227-beta): root handle stored in IndexedDB database voice-mixer-browser (src/mixBrowseStore.js, store roots, key root) and reused after one Reconnect click; requestPermission only inside the click handler; expanded state and selection are session only.
- Preview play (0.2.227-beta): each file row has Play preview / Stop preview on its own Audio element (no crossOrigin); object URL revoked on ended, error, stop, failed play and unmount cleanup; never touches the engine, transport, playhead, range, params or the Requests counter.
- Mixer box select (0.2.234-beta): drag an empty SFX/music lane to draw a box; intersecting effect clips and the music clip are selected (Shift/Ctrl adds); Delete/Backspace/X removes all selected effects in one push and the music through Remove music; picker suppressed after a box drag; pointer capture on the lanes wrap; client-pixel box hit against live DOM rects; chunk/voice lane unaffected.
- Mixer box select v2 (0.2.235-beta): box starts from any left-down with the Mixer open (document pointerdown capture; lane pans removed; block/handle/pan/range/ignored targets excluded); Shift/Ctrl adds; fixed client-pixel portal box; user-select none in the panel with inputs/textareas excepted; one-shot click suppression after a moved box; shortcuts key Drag (anywhere); docs/mixer-boxselect-diagnosis.md updated.
- Mixer box select 0.2.240-beta: a press starts a box only inside .mixer-sfx-lane; every other press returns 'not-sfx' and never starts one; the box and its hits are clamped to the lane rect so a drag that leaves it cannot paint or select the music lane, voice lane or ruler; the old musicLane/blockEl/blockRect block is gone; tests/mixerBoxOnlySfxSource.test.mjs. Not tested live.

## Decisions
- Timeline uses mixSec (longest lane capped at 660s) not voice length.
- Plan.durationSec optional override; when larger than voice buffer, engine runs to plan.durationSec.
- Export pads voice AFTER 600s limit check; limit applies to real voice only.
- Music/effects drag uses edgeCropMove (trimStart grows on left overshoot); trimDragLeft offsetMin=0.
- SFX: two fixed rows, divider, no vertical scroll; placeEffects for end-to-end multi-drop; fitMove refuses third row.
- Middle-mouse pan on lanes wrap with onPointerDownCapture; separate midPanRef; no block handlers see button 1.
- Stale musicWarning text removed; .mixer-warning user-select:none.

## Next
- Owner live test: folder tree (chevrons, keyboard, filter over opened folders, remembered folder/Reconnect, drag ghost to both lanes, preview play/stop); hint always visible and click-through; I/O range band/tint after zoom/pan; Shift+drag and handles; Loop with/without range; ranged Download; lanes repaint after panel open/close, deleted-file message, Firefox disabled title.
- Decide open items, then live lag measurement before chunk-row memoization.