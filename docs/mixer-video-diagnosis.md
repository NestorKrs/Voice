# Mixer video diagnosis (2026-12-13)

Baseline: `npm test` 2148 pass / 0 fail before any edit (one full run).
Read-only diagnosis; no src file changed.

## Files

- `src/mixVideo.js`: `VIDEO_EXTENSIONS`, `MAX_VIDEO_BYTES` 300 MB, `MAX_VIDEO_SECONDS` 600, `MAX_VIDEO_SPLIT_BYTES` 200 MB, `MAX_VIDEO_SPLIT_SECONDS` 660, `isVideoName`, `videoRejection`, `videoSplitRejection`, `videoTargetSec`, `needsResync`, `videoRailWidth`.
- `src/MixerPanel.jsx`: video state/URL :121-142; `applyVideoFile` :939-966; `splitVideoAudio` :971-1005; split effect :1010-1016; fullscreen :1018-1063; `removeVideo`/`handleRemoveVideo` :1065-1088; `handleSplitAudioRemove` :1095-1100; video drag :1107-1130; caption segments :2064-2100; SRT :2108-2142; VIDEO lane :4050-4074; dock :4151-4255; rail call :4139-4150.
- `src/MixerVideo.jsx`: `<video>` :95-111; muted/volume effect :42-47; strip :115-127; caption render :130; `VideoAudioLane` :135-192.
- `src/VideoRail.jsx`: collapsed tab :109-126; drop/Load video/offer :128-160.
- `src/srt.js`: `buildMixerCues` :53-72 (reads `startSec`/`endSec`); `buildMixerSrt` :74-76; `srtUnavailableReason` :78-85; `buildSrt` :104-124.
- `src/App.css`: dock :457-477; rail :479-501; video lane :503-509; track heads :373-381; playhead layer :375; track grid :370-372.
- Tests: `tests/mixerVideoRailSource.test.mjs`, `mixerVideoLayoutSource.test.mjs`, `mixerVideoSource.test.mjs`, `mixerVideoSplitSource.test.mjs`, `mixerVideoDockSource.test.mjs`, `srtExportSource.test.mjs`, `mixVideo.test.mjs`.

a) The video panel is `MixerPanel.jsx` (dock, lane, load, fullscreen, captions, SRT) plus `MixerVideo.jsx` (the one `<video>` and the lane waveform), `VideoRail.jsx` (empty rail), `mixVideo.js` (rules/limits), `srt.js` (SRT), `App.css` (dock/rail/lane), and the source tests listed above. `MixerBrowser.jsx` can feed a video through `onUseAsVideo`; `mixSession.js` carries the video fields; `mixSaveModel.js`/`mixExport.js` carry no video.

b) The cue text is built once per voice load in `MixerPanel.jsx` :2064-2100 (silences plus the shared clip-text mapper, stored in `captionSegments`). The dock passes `caption={null}` at :4172, so the current cue is never derived or rendered; `MixerVideo` would render it at :130 under the frame. It stopped because the hardcoded null replaced the old position lookup, and no current-cue helper exists.

c) Export SRT uses the same `captionSegments` (:2118) but `buildMixerCues` reads `s.startSec`/`s.endSec` (`src/srt.js` :57-58) while the segments are built with `start`/`end` (`MixerPanel.jsx` :2096), so every segment is filtered out and the export yields no cues; the button is enabled by `captionSegments.length > 0` at :2110. The subtitle and SRT do not share a working cue path: the subtitle is hardcoded null and the SRT drops the fields.

d) Not found in code: S/M/L only call `setVideoDockSize` (`MixerPanel.jsx` :4211-4213), which changes the dock class (:4153). `MixerVideo` is not remounted (one instance, no key, same URL) and no effect or handler depends on `videoDockSize`. There is no remount, key change, object-URL recreation or effect dependency that stops video/audio; the reported stop is not reproducible in this code.

e) The `<video>` is the only playback path (`MixerVideo.jsx` :95-111); the mix engine/export carry no video, so it is not in the Download mix. Mute works: `videoMuted` reaches `MixerVideo` :42-47, which sets `video.muted`. Remove audio (dock :4242-4250 -> :1095-1100) only clears `videoAudioInfo`; it never mutes the element and never changes the mix (it was never there). `audioRemoved` also renders the strip overlay (:4173 -> `MixerVideo.jsx` :115-127), which covers the picture with the name, so it looks like nothing happened.

f) Scrub: `playheadTimeAt` (:2868-2872) and the range drag (:2815-2843) use `timelineRef`, the `.mixer-timeline-rows` rect, with origin 0 and width W. The playhead layer (:4083, CSS :375) starts at 208px and is W-208 wide; `paintPlayhead` (:2889-2897) draws `secToX(at,100)%` of that layer. The lane area starts at 208 (CSS :370-372). Difference: the scrub box is 208px too wide and 208px too far left; the drawn line uses W-208, so at the lane start the line sits `208*(L-px)/W` px right of the pointer (L=W-208).

g) Full screen: the dock text button (:4197-4205) calls `toggleVideoFullscreen` (:1040-1063), which requests fullscreen on the video element (`fullscreenRef` set in `MixerVideo.jsx` :33-36). Escape :1031-1038 stops propagation so the app root does not close the Mixer; the browser exits. The video has `controls={false}` (`MixerVideo.jsx` :99), so no native controls. The bottom player bar is the app footer (`App.jsx` :2724) driven by `mixerCtlRef`. There is no app-root fullscreen class/layout yet (the old V2 "no fullscreen API" is stale).

h) S/M/L is not saved: `SESSION_FIELDS` (`mixSession.js` :9-36) has no dock size and `mixSaveModel.js` has no video, so the size resets to M on a panel round trip. Limits: accept 300 MB (`mixVideo.js` :4, :24), split 200 MB/660 s (:10-11, :32-36); a 250 MB file loads and its audio is not split with the exact reason.

## Root causes

1. Subtitle: PROVEN — the dock passes `caption={null}` (`MixerPanel.jsx` :4172) and no current-cue lookup exists; the built segments are only used by SRT.
2. Size buttons: NOT FOUND IN CODE — S/M/L only set `videoDockSize` (:4211-4213) and change the dock class (:4153); no remount/key/URL/effect. The reported stop cannot be reproduced.
3. Remove audio: PROVEN — `handleSplitAudioRemove` (:1095-1100) clears `videoAudioInfo` only; the element stays unmuted (`MixerVideo.jsx` :42-47) and `audioRemoved` adds the strip overlay (:115-127).
4. Playhead: PROVEN — scrub uses the full timeline-rows box with origin 0 (:2868-2872, :2815-2843) while the layer is 208px in and W-208 wide (:4083, CSS :375, :370-372); paint uses the layer (:2889-2897). 208px box mismatch.

## Proposal

1. Add a pure cue lookup (start/end or startSec/endSec) and pass the cue at the transport position to `MixerVideo`; keep the existing segments as the only source.
2. Use the lane box (left 208, width W-208) for pointer-to-time and for painting, for plain drag, Shift+drag and the range handles, at any zoom/scroll.
3. Replace the rail with the 32px dashed vertical strip; click/Enter/Space/drop loads at once; the rejection reason goes to the status log and the strip title.
4. Dock: title above the video, a size slider 320-560 with the pill markup, round Replace/Full screen icons, Remove video in the button row, Export SRT unchanged.
5. VIDEO header: mute/slider/X (Remove audio) from the dock; remove name/Duration and the in-lane name; keep Offset; add name/duration captions under the VIDEO and MUSIC lanes.
6. Remove audio mutes the element, clears the waveform and leaves the picture; loading/replacing restores audio.
7. Full screen on the app root with a class, the video large, the caption under it, the existing bottom bar, a corner exit button, Esc and fullscreenchange cleanup; no native controls.
8. Add the source tests and retarget the rail/layout/dock/split tests that name the removed markup.
9. Bump PATCH, one CHANGELOG line, the backup-log counter and the handoffs.