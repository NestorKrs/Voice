# Mixer video diagnosis (2026-12-13)

Baseline before any edit: `npm test` -> `ℹ tests 2125 / ℹ pass 2125 / ℹ fail 0` (one full run). Read-only so far; no src file changed.

## V1) Every file and function that touches video

- `src/mixVideo.js` pure rules: `VIDEO_EXTENSIONS` :3, `MAX_VIDEO_BYTES` 300 MB :4, `MAX_VIDEO_SECONDS` 600 :5, `isVideoName` :7-11, `videoRejection` :16-21 (name, then size, then empty), `videoTargetSec` :26-29, `needsResync` :34-36 (0.1 s), `videoRailWidth` :42-45.
- `src/MixerPanel.jsx`: state/video URL :121-139 (`videoUrl` starts from `restoredSnapshot.videoFile`); unmount revoke :145-154; `applyVideoFile` :917-964 (createObjectURL :926, revoke old :927, arrayBuffer :938, decodeAudio :939, `setVideoDuration`/: `setVideoAudioInfo` :941-942, error keeps picture :944-949); `removeVideo` :951-964 (revoke :951); `handleRemoveVideo` :966-974; dock picker `openVideoDockPicker` :1041-1045 and `onVideoDockFileChosen` :1047-1050; dock drop `onDockDrop` :1100-1140; panel drop `onDrop` :1161-1197; VIDEO lane render :3900-3930 (`VideoAudioLane` peaks only); rail/dock render :3993-4070 (`VIDEO_EXTENSIONS` used at :4068); caption segments :1937-1970; `onExportVideoSrt` :1974-1993; snapshot fields :2050.
- `src/MixerVideo.jsx`: `MixerVideo` :10-108. One `<video src={url}>` :73-86 (`controls={false}`, `playsInline` :78, `preload="metadata"` :79, `onError` :81, `onLoadedMetadata` :82-85); play/seek effect :37-67; strip :90-102. `VideoAudioLane` :110-167 is a waveform canvas only.
- `src/VideoRail.jsx`: collapsed tab / `Load video` / audio offer / drag-drop / hidden input :52-160; `accept` = video only when a video is loaded, video+music otherwise :26-29.
- `src/MixerBrowser.jsx`: folder panel "use as video" :237 calls `onUseAsVideo(file)`.
- `src/App.jsx`: passes `applyVideoFile` as `onUseAsVideo` :2651; `mixerSessionRef` :470, cleared :1203 and :2208.
- `src/mixSession.js`: `SESSION_FIELDS` includes `videoFile`, `videoName`, `videoDuration`, `videoOffset`, `videoMuted`, `videoVolume`, `videoAudioRemoved` :12-27.
- `src/mixSaveModel.js`: no `video` (grep empty), so the video is not in a saved project. `src/mixPositionStore.js` stores only view/position/rate.

## V2) Full screen

- `grep -rn "requestFullscreen\|fullscreenElement" src tests` -> no output. No fullscreen CSS rule (the only "fullscreen" text in App.css is the Text panel's text-fullscreen mode :250-285), no fullscreen key handler; the Mixer Escape handler just closes the Mixer (`src/App.jsx:2474`, the `onKeyDown` on the app root).
- `autoPlay`: no `autoPlay` anywhere in `src`; the element has `playsInline` (`MixerVideo.jsx:78`) and no autoPlay.
- Can any run on load? Nothing exists to run. The full-screen therefore cannot come from app code. UNPROVEN (browser behaviour or a mis-attribution).

## V3) Video element and CSS

- Markup: one `<video>` only (`grep -rn "<video" src` -> `MixerVideo.jsx:73`), inside `.mixer-video-frame` :444 (`width:100%; aspect-ratio:16/9; overflow:hidden`) and `.mixer-video` :445 (`width:100%; height:100%; object-fit:contain; background:#000`).
- The frame sits in `.mixer-video-stage` :454 inside `.mixer-video-dock` :458 (`max-width:100%`) and the S/M/L dock widths :459-461 (320/420/560 px), so the picture is at most the dock width, scaled by contain.
- A 1920x1080 natural size cannot cover the app through this path: CSS constrains it. No other element renders the video at natural size. PROVEN for the dock/rail path; UNPROVEN for any path that ignores these rules (none found).

## V4) Load path, memory, limits

- Picture: `URL.createObjectURL(file)` :926 only; the URL is served to `<video src>` and revoked on replace :927, remove :951 and unmount :147-152.
- Audio: immediately after, `file.arrayBuffer()` :938 (whole file copy) -> `decodeAudioData` :4089 (whole-file decode) -> `channels[0]` -> `buildPeaks` :941 -> `videoAudioInfo` holds only `{peaks, seconds, rate}` :942. The decoded PCM is local and not retained; the File/URL/blob is the persistent source.
- No size or length guard before the read/decode: `MAX_VIDEO_BYTES`/`MAX_VIDEO_SECONDS` are defined in `mixVideo.js` but `MixerPanel` never uses them (grep: only the module and its test). A 500 MB or 2 h video is read and decoded whole. No limit anywhere in the panel.
- The picture state is set before the first `await`, so the picture appears while the decode runs; a failed decode keeps the picture and shows the reason :944-949.

## V5) Drop routing (bubbling)

- Panel drop :1161-1197: browser handles and file drops both route by `isVideoName` -> `applyVideoFile` else `applyMusicFile`; >1 file is refused.
- Dock drop :1100-1140: any single file (no extension check) -> `applyVideoFile`; an audio file there is refused with the video reason. It never reaches the music.
- Rail `handleFiles` :62-78: video -> `onReplace`; audio with no video -> offer "Load as music"; otherwise the exact rejection. Rail handlers call `stopPropagation` :100-110, the dock too :1100-1140, so one drop is handled once.
- A video with a non-video extension (.avi, .mkv) reaches the music branch and is refused with the music message; it is never mixed into the music. PROVEN.

## V6) What can throw / error boundary

- PROVEN: `MixerPanel.jsx:30` imports `videoTargetSec, isVideoName, videoRejection` from `./mixVideo.js`; `VIDEO_EXTENSIONS` is not imported. `:4068` uses it in the dock actions row. The dock renders whenever `videoUrl` is set (:4005), so the first render after a load throws `ReferenceError: VIDEO_EXTENSIONS is not defined` during render. With no error boundary (grep `ErrorBoundary|componentDidCatch` in `src` -> empty), React unmounts the root: the app is dead until restarted.
- The owner's evidence matches this exactly (`uncaught ReferenceError ... MixerPanel.jsx:4068:65`, then "An error occurred in the <MixerPanel> component").
- Effect dependency declared below the effect: not found for any video effect (the mute/volume effect :30-35 and playback effect :37-67 depend on props and state declared above). Null ref: `videoRef` is guarded everywhere. Other throw sources: UNPROVEN (not enumerable by reading).

## V7) Saving and restoring

- In-memory session only: `mixSession.js` carries the video fields; `MixerPanel` restores them at :121-131 from `sessionRef`; `mixerSessionRef` is a ref in `App.jsx` :470 and is cleared on text change/new text :1203, :2208. It dies with the page.
- Not saved: `mixSaveModel.js` has no video; `mixPositionStore.js` only view/position/rate. So the video is restored on a panel open/close in the same page, never on app startup. "Never auto-restore on startup" is already true; the restore at :121 is a panel session restore, and a page reload starts with no video.

## V8) SRT

- `src/srt.js`: `formatSrtTime` :4-15 (HH:MM:SS,mmm, past 1 h works: 3661.0075 -> 01:01:01,008), `buildSrt` :20-44 (skips empty/zero spans, renumbers, trailing newline).
- Clip editor SRT: `ClipEditor.jsx:1170-1210` builds and saves `.srt` from cuts.
- Mixer SRT: `MixerPanel.jsx:1937-1993` builds `captionSegmentsRef` from the voice (silences + clip-text mapper, needs `voiceOffsets`/`voiceIndexes`/`chunkTexts` :1943-1946) and `onExportVideoSrt` :1974-1993 builds `buildSrt(...)` and saves `base + '.srt'` with `saveFile` before any await. The button is at :4067 in the dock actions row.
- Reachability: the button is inside the same dock that throws at :4068, so after a video load it never renders. That is why the SRT looks missing.
- Content gap: `captionSegmentsRef` stays empty when the voice has no offsets/indexes. A clip pushed to the Mixer returns only `{samples, rate, scopeId}` (`App.jsx:2384-2385` and `pushClipToMixer` :2101-2133), so its SRT would be empty ("No voice caption to export yet."). PROVEN.

## Root causes

1. PROVEN: missing import of `VIDEO_EXTENSIONS` at `MixerPanel.jsx:30`, used at :4068 inside the dock that renders on every video load. Render error, no error boundary, app unmounts. The reported crash.
2. PROVEN: `applyVideoFile` reads and decodes the whole file for the audio at :938-942 with no size/length guard; the 300 MB/600 s constants are unused.
3. PROVEN (SRT): the Export SRT button is in the crashing dock, so it is unreachable after a video load.
4. PROVEN (SRT content): clip-pushed voices have no offsets/indexes, so no caption segments can be built for them.
5. UNPROVEN: the full-screen. No fullscreen API, CSS or key handler exists; nothing runs on load.
6. UNPROVEN: any other render/effect throw. The only proven throw is the missing name.

## Proposal

1. `MixerPanel.jsx:30`: import `VIDEO_EXTENSIONS` with the other `mixVideo` names; the crash ends at the render.
2. Picture from the URL only: set URL/name first, then read/decode the audio separately, only up to 200 MB and 660 s; over the limit keep the picture and show the exact reason; revoke on replace/remove/unmount (already at :927/:951/:147-152).
3. Error boundary around the video panel only (error message + "Remove video"); log each load step (name, size, duration, result) to the status log; no requestFullscreen on load; no auto-restore of a file on startup (:121).
4. Side panel: 100% width, height auto, max-height to the panel, contain, playsInline, no autoPlay; Full screen button calls `requestFullscreen` in the click handler; Escape does not close the Mixer while fullscreen; play/pause/seek follow the transport, resync past 0.15 s, hold the last frame; mute the element when the split audio is on the timeline; Remove video removes picture and split audio, the split audio can be removed alone.
5. SRT: reuse `onExportVideoSrt`/:1974 and `buildSrt`; add "Download SRT" next to the Mixer Download, disabled with the exact reason without voice audio or text; cues from the spoken text, chunk start from the joined audio, sentence times from the alignment map, proportional by character count without a map; max 2 lines of 42 chars, 1-7 s, no overlap; HH:MM:SS,mmm; UTF-8; `<base>.srt`; log cues and estimated-chunk count; the save dialog opens before the first await.
6. Tests: pure helpers for the limits and messages (200 MB, 660 s, exact text) and source checks for URL-only picture, error boundary, no fullscreen on load; every assertion must be able to fail.