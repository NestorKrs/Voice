# Handoff

Date: 2026-12-28 | Version: 0.2.382-beta | Backup counter: 1

## What was done
- Voice lane mute/volume now reaches the live preview engine: mixEngine exposes setVoiceGain and MixerPanel calls it from an effect on params.voiceGain, so the mute button and slider level the preview (the engine's voiceGain node was created and never written; only export used params.voiceGain).
- Video lane volume can reach the slider maximum: the setter clamped to 1 while the input max is 1.5; it now clamps to 1.5 and the export video gain uses the same 1.5 ceiling.
- SFX clip drops can leave their lane: onSfxBlockMove found the target lane with document.elementFromPoint, which returned the dragged block itself (inside the source lane), so targetTrack was always the source; it now picks the lane whose rectangle contains the pointer. The drop pre-check in onSfxBlockUp now carries the target track, matching the commit.

## Change summary
- Version: 0.2.381-beta -> 0.2.382-beta (one PATCH bump).
- Files: src/mixEngine.js (setVoiceGain + API), src/MixerPanel.jsx (voice gain effect, video clamp 1.5, export ceiling 1.5, lane lookup, onUp track), tests/mixerVolumeWheelSource.test.mjs (one assertion retargeted from 1 to 1.5, renamed).

## Verified here
- Build: `npx vite build --configLoader native --outDir /tmp/dist-check --emptyOutDir` passed (154 modules).
- Final `npm test` after bookkeeping: 2703 pass, 0 fail, 11 suites (exit 0).
- One pre-existing source assertion pinned the old video clamp at 1; it encoded the bug, so it was retargeted to 1.5 and named in the report. No other assertion changed.

## Not verified here
- Live audio: the preview was not played in the browser harness, so the voice mute effect on audible output is code-wired but not heard.
- Browser drag: the harness could not open the Mixer panel (the Mixer button was not found after navigation on two attempts), so the cross-track drop was not driven end to end in a browser. The lane-rect lookup is the fix; the owner must drag a clip from track 2 to track 3 and confirm it lands there.
- The video slider maximum was verified by the retargeted source assertion, not by moving the thumb with a video loaded.

## Known bugs
- None new. Fresh-load videoAudioInfo null remains unproven (older note).

## Open decisions
- None.

## Next steps in order
- Owner loads a voice and video, plays, mutes/unmutes VOICE, drags a clip across tracks, and sets the video slider to the far right; then ships from the P75.

## Files not yet committed
- package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md
- src/MixerPanel.jsx, src/mixEngine.js, tests/mixerVolumeWheelSource.test.mjs