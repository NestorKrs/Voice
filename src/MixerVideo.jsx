// The Mixer video reference: the picture in the right rail and the video
// audio lane (waveform only). The <video> element is the only playback path;
// it follows the transport position the existing loop publishes, and this
// component never starts its own timer.
import { useEffect, useRef, useState } from 'react';
import { needsResync, videoTargetSec } from './mixVideo.js';

export const VIDEO_ERROR_TEXT = 'This browser cannot play this video format.';

// videoFormatError(code) appends the media error code when the element
// reports one, so the panel shows the exact browser reason.
export function videoFormatError(code) {
  return code ? VIDEO_ERROR_TEXT + ' (media error code ' + code + ')' : VIDEO_ERROR_TEXT;
}

export function MixerVideo({
  url, name, durationSec, offsetSec, positionSec, playing, visible, loop, caption, audioRemoved, stripActive, error, muted, volume, fullscreenRef, aspectRatio = null, children,
  onLoadedMetadata, onMetadata, onPlayError,
  onStripPointerDown, onStripPointerMove, onStripPointerUp, onStripPointerCancel, onStripDoubleClick,
}) {
  const videoRef = useRef(null);
  const lastPlayRef = useRef(false);
  const [elementError, setElementError] = useState('');

  // MixerPanel owns the object URL and revokes it on replace, remove and a
  // real panel unmount. This component never revokes: the rail mounts and
  // unmounts this element without changing the URL, and a revoke here would
  // kill a blob the panel is still serving (ERR_FILE_NOT_FOUND on reload).
  useEffect(() => { setElementError(''); }, [url]);

  // The full-screen button needs the element itself; the panel passes a ref.
  const setVideoNode = (node) => {
    videoRef.current = node;
    if (fullscreenRef) fullscreenRef.current = node;
  };

  // The panel owns the URL and the mute/volume state; this effect is the
  // only writer of the element's own muted and volume. It runs on mount and
  // on every change and never revokes the URL, so a StrictMode remount with
  // the same URL re-applies the values and keeps playing.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted || audioRemoved;
    video.volume = volume;
  }, [muted, volume, audioRemoved]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const looped = Boolean(loop) && durationSec > 0;
    const visibleNow = looped ? positionSec >= offsetSec : visible;
    const targetSec = looped
      ? ((positionSec - offsetSec) % durationSec + durationSec) % durationSec
      : videoTargetSec(positionSec, offsetSec, durationSec).sec;
    const target = { sec: targetSec, visible: visibleNow };
    const pastEnd = durationSec > 0 && positionSec - offsetSec >= durationSec && !looped;
    if (!playing || !target.visible) {
      if (!video.paused) video.pause();
      lastPlayRef.current = false;
      if (!target.visible) {
        // Past the end the last frame stays on screen; before the start the
        // first frame does. A seek that cannot happen yet is ignored.
        const hold = pastEnd ? durationSec : 0;
        if (durationSec > 0 && Math.abs(video.currentTime - hold) > 0.05) {
          try { video.currentTime = hold; } catch { /* not seekable yet */ }
        }
        return;
      }
      if (needsResync(video.currentTime, target.sec)) {
        try { video.currentTime = target.sec; } catch { /* not seekable yet */ }
      }
      return;
    }
    if (!target.visible) {
      if (!video.paused) video.pause();
      lastPlayRef.current = false;
      return;
    }
    if (needsResync(video.currentTime, target.sec)) {
      try { video.currentTime = target.sec; } catch { /* not seekable yet */ }
    }
    if (video.paused && !lastPlayRef.current) {
      lastPlayRef.current = true;
      const pending = video.play();
      if (pending && typeof pending.catch === 'function') {
        pending.catch((e) => {
          lastPlayRef.current = false;
          if (onPlayError) onPlayError(e && e.message ? e.message : 'play');
        });
      }
    }
  }, [playing, positionSec, offsetSec, durationSec, visible, loop, url, onPlayError]);

  return (
    <div className="mixer-video-block">
      <div
        className={'mixer-video-frame' + (stripActive ? ' mixer-video-frame-dragging' : '') + (aspectRatio ? ' mixer-video-frame-portrait' : '')}
        style={aspectRatio ? { aspectRatio } : undefined}
      >
        {url ? (
          <video
            ref={setVideoNode}
            className="mixer-video"
            src={url}
            controls={false}
            playsInline
            preload="metadata"
            aria-label={name || 'Video reference'}
            onError={(event) => {
              const code = event.currentTarget.error && event.currentTarget.error.code;
              setElementError(videoFormatError(code));
            }}
            onLoadedMetadata={(event) => {
              if (onLoadedMetadata) onLoadedMetadata(event.currentTarget.duration);
              if (onMetadata) onMetadata(event.currentTarget.duration, event.currentTarget.videoWidth, event.currentTarget.videoHeight);
            }}
          />
        ) : (
          <div className="mixer-video-empty">No video loaded.</div>
        )}
        {url && stripActive ? (
          <div
            className={'mixer-video-strip' + (stripActive ? ' mixer-video-strip-dragging' : '')}
            title="Drag to move the video start. Double-click to reset."
            onPointerDown={onStripPointerDown}
            onPointerMove={onStripPointerMove}
            onPointerUp={onStripPointerUp}
            onPointerCancel={onStripPointerCancel}
            onDoubleClick={onStripDoubleClick}
          >
            <span className="mixer-video-strip-name">{name}</span>
          </div>
        ) : null}
        {children}
      </div>
      {elementError || error ? <div className="mixer-video-error" role="alert">{elementError || error}</div> : null}
      <div className="mixer-video-caption">{caption || ''}</div>
    </div>
  );
}

export function VideoAudioLane({
  peaks, durationSec, offsetSec, muted, reason, viewStartSec, viewSpanSec, dragActive, loop, mixSec,
  onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onDoubleClick,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const css = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(css.width * dpr));
    canvas.height = Math.max(1, Math.round(css.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!peaks || !durationSec || viewSpanSec <= 0) return;
    const styles = getComputedStyle(canvas.closest('.mixer-panel') || document.documentElement);
    const accent = styles.getPropertyValue('--accent').trim() || '#4fa9a2';
    const line = styles.getPropertyValue('--line').trim() || '#888888';
    const x0 = ((offsetSec - viewStartSec) / viewSpanSec) * canvas.width;
    const x1 = ((offsetSec + durationSec - viewStartSec) / viewSpanSec) * canvas.width;
    if (x1 <= 0 || x0 >= canvas.width) return;
    const centre = canvas.height / 2;
    // buildPeaks returns a {levels:[{mins,maxes}]} pyramid, not a flat
    // array; drawing peaks[i] gave NaN->0 for every column (flat line).
    // Pick the level whose block fits about one pixel and draw signed min/max.
    let mins = null;
    let maxes = null;
    if (peaks.levels && peaks.levels.length) {
      const samplesPerPixel = durationSec > 0 && peaks.total > 0 ? (peaks.total / durationSec) * viewSpanSec / Math.max(1, canvas.width) : 0;
      let level = 0;
      for (let l = 1; l < peaks.levels.length; l += 1) {
        if (peaks.baseBlock * 2 ** l > samplesPerPixel) break;
        level = l;
      }
      mins = peaks.levels[level].mins;
      maxes = peaks.levels[level].maxes;
    }
    // Draw one span of the video waveform. A loop repeats the same span at
    // each period so the lane shows the video to the end of the mix.
    const drawWindow = (startSec) => {
      const leftX = ((startSec - viewStartSec) / viewSpanSec) * canvas.width;
      const rightX = ((startSec + durationSec - viewStartSec) / viewSpanSec) * canvas.width;
      if (rightX <= 0 || leftX >= canvas.width) return;
      const left = Math.max(0, leftX);
      const right = Math.min(canvas.width, rightX);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = Math.round(left); x < right; x += 2) {
        const frac = (x - left) / Math.max(1, right - left);
        let low = 0;
        let high = 0;
        if (mins) {
          const idx = Math.min(mins.length - 1, Math.floor(frac * mins.length));
          low = mins[idx];
          high = maxes[idx];
        }
        ctx.moveTo(x + 0.5, centre - high * centre);
        ctx.lineTo(x + 0.5, centre - low * centre);
      }
      ctx.stroke();
    };
    drawWindow(offsetSec);
    if (loop && mixSec > durationSec) {
      for (let k = 1; offsetSec + k * durationSec < mixSec; k += 1) drawWindow(offsetSec + k * durationSec);
    }
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(0, centre + 0.5);
    ctx.lineTo(canvas.width, centre + 0.5);
    ctx.stroke();
  }, [peaks, durationSec, offsetSec, viewStartSec, viewSpanSec, loop, mixSec]);

  return (
    <div
      className={'mixer-lane mixer-lane-video' + (dragActive ? ' mixer-lane-dragging' : '') + (muted ? ' mixer-lane-muted' : '')}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onDoubleClick={onDoubleClick}
    >
      <canvas className="mixer-lane-canvas mixer-video-canvas" ref={canvasRef} />
      {!peaks && reason ? <div className="mixer-video-lane-reason" role="alert" title={reason}>{reason}</div> : null}
    </div>
  );
}