# Mixer video behavior

Read-only diagnosis, 2026-12-11, version 0.2.270-beta. No source, test or bookkeeping file was changed. This records what the Mixer video controls do and where the audio path stops.

## a) Mute

- Button: `src/MixerPanel.jsx:3661-3666` — aria-label/title `Mute video audio` / `Unmute video audio`, `onClick={toggleVideoMute}`; the handler (`:976`) only calls `setVideoMuted`.
- Props to `MixerVideo`: `src/VideoRail.jsx:134-153` passes `url, name, durationSec, offsetSec, positionSec, playing, visible, caption, audioRemoved, stripActive, error, onMetadata, onPlayError, onStrip*` — no `muted`, no `volume`.
- `<video>`: `src/MixerVideo.jsx:61-74` — `src={url}`, `controls={false}`, `playsInline`, `preload="metadata"`, `aria-label`, `onError`, `onLoadedMetadata`. No `muted`, `volume` or `playbackRate`.
- No effect or JSX sets `video.muted`, `video.volume` or `playbackRate`. The only `muted` prop is `muted={videoMuted}` at `src/MixerPanel.jsx:3771`, passed to `VideoAudioLane`; `src/MixerVideo.jsx:143` adds `mixer-lane-muted`, and `src/App.css:476` sets `opacity: 0.45`. So the mute state reaches the waveform lane opacity only; the `<video>` keeps playing at full volume.
- The volume slider (`src/MixerPanel.jsx:3667-3669`, state `:126`, setter `:977`) is also state only; nothing writes `video.volume`.

## b) Remove

- `Remove video audio` — `src/MixerPanel.jsx:3673`: `disabled={!videoAudioInfo}`, title `Remove video audio (keeps the picture, muted)`, `onClick={removeVideoAudio}`. Enabled only when `videoAudioInfo` is non-null (audio decoded in `applyVideoFile`, `:937`); disabled with no video, after a decode failure (`:939`), immediately after a click (`:971`), and during the async decode after selecting a file.
- `removeVideoAudio` (`:968-974`) sets `videoAudioRemoved`, `videoMuted`, clears `videoAudioInfo` and the error. It does not clear `videoUrl`, stop playback, revoke the URL, or write `video.muted`. The picture and audio keep playing; the waveform disappears and the lane dims. The title's "muted" is not true at the element.
- `Remove video` — `src/MixerPanel.jsx:3674`: no `disabled` prop (enabled whenever the header is rendered, i.e. `videoUrl` is non-null), title `Remove video`, `onClick={handleRemoveVideo}`. `handleRemoveVideo` (`:961-965`) collapses the rail and clears the aspect, then `removeVideo` (`:945-958`) revokes the object URL, clears `videoFileRef`, `videoUrl`, name, duration, offset, muted, volume, `videoAudioRemoved`, `videoAudioInfo` and the error. It removes the `<video>` and the whole current video reference (the rail collapses to its tab), but not the file on disk or an already-saved project; the next save omits it. Voice/music/SFX and the mix are untouched, and the video audio is never mixed into the mix (no `video` in `src/mixPlan.js`, `src/mixEngine.js`, `src/mixExport.js`, `src/mixCore.js`).

## c) Audio quality

- Trace: file -> `applyVideoFile` (`src/MixerPanel.jsx:912-943`) -> `URL.createObjectURL(file)` (`:921`) -> `file.arrayBuffer()` + `decodeAudio` (`:933-934`) only to read duration (`:935`) and build waveform peaks (`:937`) -> `<video src={url} preload="metadata">` (`src/MixerVideo.jsx:61-74`).
- `decodeAudio` (`:3992-4004`) creates an `AudioContext`, decodes a copy of the bytes, and closes it. It does not feed the media element.
- No transcode, no Web Audio graph on the element (no `MediaElementAudioSourceNode`, gain, convolver or destination), no `volume`/`playbackRate`/sample-rate assignment, no canvas capture. The playback path is the file through the blob URL to the media element.
- If the audio quality is bad, the file or the browser output is the likely cause. Live checks: same file in a plain `<video>`, system volume, another player, speakers vs headset. No codec is guessed.

## d) Label and order

- `VIDEO AUDIO` appears exactly once: `src/MixerPanel.jsx:3657`, a track header span, conditional on `videoUrl` (`:3655`).
- Lane order is explicit JSX, not an array: headers VOICE `:3638`, VIDEO AUDIO `:3657`, SFX `:3679`, MUSIC `:3707`; lanes VOICE `:3756`, VIDEO AUDIO `:3764`, SFX `:3784`, MUSIC `:3848`. The video lane is second when a video is loaded, not last; MUSIC is last.
- The lane header is `VIDEO AUDIO`; the phrase `video audio` also appears in the mute and remove button titles (`Mute video audio`, `Remove video audio`). The timeline lane itself shows the file name (`src/MixerVideo.jsx:151`, `name={videoName}`).

Root cause: The mute and volume state never reaches the `<video>`; only the lane opacity is driven by it, so the buttons and the Remove audio title promise a mute the media element does not perform.

Failure layer: (a) wiring — the handler sets state, but the state is not wired to the media element; the lane class is its only consumer.

Smallest fix: Pass `videoMuted` and `videoVolume` as props through `VideoRail` into `MixerVideo` and apply them to the `<video>` in an effect keyed on those props (`video.muted = muted; video.volume = volume`) on mount and change. Change the `Remove video audio` title to what it does (removes the waveform and dims the lane) or route that button through the same effect so the title is true.

Live checks (owner): mute on a loaded video; both X buttons; audio quality on the actual file and on speakers/headset; confirm the video lane is not last in the lane order.