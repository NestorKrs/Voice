# Mixer Timeline Diagnosis

## Baseline
- npm test: 1708 pass, 0 fail

## Step 0
- Required files exist: src/mixSfxLane.js src/mixSfx.js src/mixView.js src/mixDrag.js
- grep mixTimeline/mixEdgeCrop: nothing found (exit 1)

## T1) "Music starts after the end of this voice"
**Set**: src/MixerPanel.jsx:372-374. **Cleared**: 336, 431, 460.
**Condition**: `voiceSec <= musicEndSec` (music.seconds + offsetIntoMusicSec).
**Why offset 0.0 s**: Condition checks music END > voice end, not start. Long music at offset 0 triggers it.
**Why text-selected (blue)**: `<div className="mixer-warning">{musicWarning}</div>` (line 2107). CSS `.mixer-warning` (App.css:363) lacks `user-select: none`.
**Root cause**: Stale state (not cleared on offset drag) AND wrong comparison (message says "starts after" but math checks end).

## T2) Voice length as timeline length in MixerPanel.jsx
**Must use mixSec**: lines 1084, 1086-1088, 1092-1093, 1096-1097, 1100-1101, 1109, 1115, 1117, 1132-1133, 1195, 1242, 1254, 1320, 1323, 1631, 1642, 1644, 1673, 1717, 1833, 1835, 1838, 1850, 2129.
**Keep voice length**: line 1872 (voice text), lines 228-230, 251 (duck envelope), lines 986-988 (plan voice length).

## T3) Engine and plan
**mixPlan.js buildMixPlan**: line 85 `durationSec = voiceLength/rate`.
**mixEngine.js load**: line 106 `durationSec = voiceLength/sampleRate`.
**Engine clamps**: getPosition (314), seek (299), play (276) all clamp to durationSec.
**Answer**: Engine CANNOT run longer than voice buffer currently.
**Must change**: buildMixPlan accepts optional durationSec; load accepts optional durationSec; getPosition/seek/play clamp to plan.durationSec when > voice buffer; voice source ends at buffer end.

## T4) Export
**renderMix**: line 10-13 voice limit check; line 16 sfx bus uses `totalSec: seconds` (voice length); line 22 n=voice.length.
**mixDown**: output length = voice length; throws if sfx bus length != voice length.
**Fix**: In renderMix, after 600s check, pad voice with padToSeconds(voice, rate, mixSec); sfx bus uses padded length.

## T5) Music offset and drag
**offsetBounds**: line 111 `{min: -fullMusicSeconds(), max: durationSec}`.
**Block drag**: lines 1702-1746. Line 1708 bounds.min = -fullMusicSeconds(); line 1724 clamps to bounds.min; line 1745 commits negative offset.
**Disappears**: negative offset moves block left off-screen.
**Overshoot-to-trimStart**: In onMusicPointerMove, when total<0 set offsetSec=0, trimStartSec=min(trimStart0-total, trimEnd0-MIN_TRIM); commit both in one commitMusicClip; trimDragLeft offsetMin=0.

## T6) Effects
**packRows** (mixSfx.js:87-105): returns {rows, rowCount}. Greedy row packing by offset order.
**applyEffectFiles**: line 558 uses `placeOffset(position, durationSec)` (voice duration).
**Sfx move**: onSfxBlockDown/Move/Up/Cancel.
**Trim handles**: lines 1923-1924, rendered on every block, 8px, DOM-order z-index.
**Fade handles**: lines 1925-1926, on ramp ends.
**Music fade SVG**: lines 2047-2060: polygon fill + line hypotenuse, className mixer-fade-fill/mixer-fade-line.

## T7) Pan
**Handlers**: onPanDown (1621) checks button!==0; onPanMove (1637) 4px threshold; onPanUp (1647); onPanCancel (1662).
**setMixView**: line 1073-1083, clamps via ensureVisible.
**Middle-button handler**: NONE.
**Where capture handler sits**: On .mixer-lanes-wrap (line 1875) with onPointerDownCapture checking button===1, preventDefault+stopPropagation, separate midPanRef, pointer capture on wrap.

## Proposal
1. Create src/mixTimeline.js: mixSeconds, clipEndSec, padToSeconds
2. Create src/mixEdgeCrop.js: edgeCropMove with round3
3. Edit src/mixSfxLane.js: add SFX_MAX_ROWS=2, rowsNeeded, placeEffects, fitMove
4. Edit MixerPanel.jsx: compute mixSec from committed values; replace timeline geometry voice length with mixSec; keep voice waveform/text
5. Edit mixPlan.js: buildMixPlan optional durationSec
6. Edit mixEngine.js: load optional durationSec; clamp to plan.durationSec
7. Edit mixExport.js: renderMix optional totalSec; pad voice after 600s check; sfx bus padded length
8. Remove stale musicWarning text; add user-select:none to .mixer-warning
9. Music block drag: edgeCropMove, commit both offsetSec+trimStartSec, trimDragLeft offsetMin=0
10. Sfx block drag: edgeCropMove + fitMove, commit both
11. SFX lane: two rows (70px), divider, no vertical scroll, packRows row clamp to 1
12. applyEffectFiles calls placeEffects with mixSec; multi-drop end-to-end
13. SFX fade triangles from music markup; trim handles on blocks >24px screen width
14. Middle-mouse capture on lanes wrap with midPanRef; onMouseDown/onAuxClick preventDefault button 1

## Stop conditions
- No forbidden file edits needed (mixEngine.js load signature change allowed).
- History/undo: commitMusicClip pushes one entry with both offsetSec and trimStartSec; undo restores both.
- mixSfxLane.js edits allowed per task 2.