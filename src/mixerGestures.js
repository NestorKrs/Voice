import { timeFromX } from './mixerTime.js';

// Playhead scrub for the Mixer ruler and the Shift+scrub lanes capture.
// Pure of React: every value arrives in deps and every write goes through the
// refs and setters the caller passes, so the drag runs without a component.
// paintPlayhead and laneBox stay in the caller because the playback loop
// paints every frame and the other drags share laneBox.
export function createPlayheadDrag(deps) {
  const {
    playheadDragRef,
    timelineRef,
    laneBox,
    viewSec,
    voiceInfo,
    mixSec,
    engineRef,
    playing,
    setPlaying,
    setPosition,
    showStatus,
    logEvent,
    suppressNextClick,
    paintPlayhead,
    movePx,
  } = deps;

  const playheadTimeAt = (clientX, rect = laneBox()) => {
    if (!rect || rect.width <= 0) return null;
    return timeFromX(clientX, rect.left, rect.width, viewSec().startSec, viewSec().spanSec);
  };

  const seekEngineAt = (at, commit) => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      engine.seek(at);
      if (commit) setPosition(at);
    } catch (e) {
      showStatus(e.message, true);
      logEvent('Mixer scrub failed: ' + e.message);
    }
  };

  const onPlayheadPointerDown = (event, fromLane = false) => {
    if (event.button !== 0 || !voiceInfo || mixSec <= 0 || !engineRef.current) return;
    event.stopPropagation();
    event.preventDefault();
    const box = event.currentTarget;
    if (box.setPointerCapture) box.setPointerCapture(event.pointerId);
    playheadDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      pendingX: event.clientX,
      raf: 0,
      wasPlaying: playing,
      moved: false,
      settled: false,
      fromLane,
    };
  };

  const onPlayheadPointerMove = (event) => {
    const drag = playheadDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !voiceInfo) return;
    drag.pendingX = event.clientX;
    if (drag.raf) return;
    drag.raf = requestAnimationFrame(() => {
      drag.raf = 0;
      if (drag.settled) return;
      const rect = timelineRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const at = playheadTimeAt(drag.pendingX, rect);
      if (at === null) return;
      paintPlayhead(at);
      if (!drag.moved && Math.abs(drag.pendingX - drag.startX) < movePx) return;
      if (!drag.moved) {
        drag.moved = true;
        if (drag.wasPlaying) {
          try { engineRef.current?.pause(); setPlaying(false); } catch (e) { showStatus(e.message, true); }
        }
      }
      seekEngineAt(at, false);
    });
  };

  const onPlayheadPointerUp = (event) => {
    const drag = playheadDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    const rect = timelineRef.current?.getBoundingClientRect();
    const at = playheadTimeAt(event.clientX, rect);
    const moved = drag.moved || (at !== null && Math.abs(event.clientX - drag.startX) >= movePx);
    if (at !== null) {
      paintPlayhead(at);
      if (moved && drag.wasPlaying) {
        try { engineRef.current?.pause(); } catch (e) { showStatus(e.message, true); }
        seekEngineAt(at, true);
        try { if (engineRef.current?.play()) setPlaying(true); } catch (e) { showStatus(e.message, true); logEvent('Mixer resume failed: ' + e.message); }
      } else {
        seekEngineAt(at, true);
      }
    }
    drag.settled = true;
    if (drag.fromLane) suppressNextClick();
  };

  const onPlayheadPointerCancel = (event) => {
    const drag = playheadDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
    const box = event.currentTarget;
    if (box.hasPointerCapture && box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    const rect = timelineRef.current?.getBoundingClientRect();
    const at = playheadTimeAt(event.clientX, rect);
    const moved = drag.moved || (at !== null && Math.abs(event.clientX - drag.startX) >= movePx);
    if (at !== null) {
      paintPlayhead(at);
      if (moved && drag.wasPlaying) {
        try { engineRef.current?.pause(); } catch (e) { showStatus(e.message, true); }
        seekEngineAt(at, true);
        try { if (engineRef.current?.play()) setPlaying(true); } catch (e) { showStatus(e.message, true); }
      } else {
        seekEngineAt(at, true);
      }
    }
    drag.settled = true;
  };

  return { onPlayheadPointerDown, onPlayheadPointerMove, onPlayheadPointerUp, onPlayheadPointerCancel };
}