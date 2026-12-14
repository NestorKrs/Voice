import { timeFromX } from './mixerTime.js';
import { pxToSec, trimDragLeft, trimDragRight, fadeDrag } from './mixDrag.js';
import { SNAP_PX, snapSeconds } from './mixSnap.js';
import { clampTrim, trimmedSeconds } from './mixTrim.js';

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

// Music trim handle drag for the Mixer. Pure of React: refs arrive as ref
// objects and every panel-declared value or setter arrives in deps.
export function createTrimDrag(deps) {
  const { trimDragSnapshotRef, dragRef, musicLaneRef, musicInfo, musicTrim, params,
    durationSec, fullMusicSeconds, offsetBounds, pxPerSec, setTrimPreview,
    setDragOffset, setSnapping, commitMusicClip, reloadMusicEngine } = deps;

  const onTrimHandleDown = (side) => (event) => {
    if (!musicInfo || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const box = event.currentTarget;
    const lane = musicLaneRef.current;
    if (!lane) return;
    const rect = lane.getBoundingClientRect();
    if (rect.width <= 0) return;
    box.setPointerCapture(event.pointerId);
    const total = fullMusicSeconds();
    const base = musicTrim || { startSec: 0, endSec: total };
    const lanePps = pxPerSec(rect.width);
    if (lanePps <= 0) return;
    // Snapshot at pointer down: committed values + pointer position + pxPerSec
    trimDragSnapshotRef.current = {
      startSec0: base.startSec,
      endSec0: base.endSec,
      offsetSec0: params.musicStartSec,
      x0: event.clientX,
      pxPerSec0: lanePps,
      lanePx: rect.width,
      side,
      pointerId: event.pointerId,
    };
    setTrimPreview(base);
    dragRef.current = {
      kind: 'trim',
      side,
      pointerId: event.pointerId,
      moved: false,
    };
  };

  const onTrimHandleMove = (event) => {
    const snap = trimDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'trim' || drag.pointerId !== event.pointerId) return;
    const dPx = event.clientX - snap.x0;
    const dSec = pxToSec(dPx, snap.pxPerSec0);
    if (Math.abs(dSec) < 0.001) return;
    drag.moved = true;
    let preview;
    let snapActive = false;
    const bounds = offsetBounds();
    if (snap.side === 'left') {
      preview = trimDragLeft({
        startSec0: snap.startSec0,
        endSec0: snap.endSec0,
        offsetSec0: snap.offsetSec0,
        dSec,
        offsetMin: 0,
        offsetMax: bounds.max,
      });
      if (event.ctrlKey && snap.lanePx > 0) {
        const thresholdSec = SNAP_PX / snap.pxPerSec0;
        const edgeSec = preview.offsetSec;
        const snappedEdge = snapSeconds(edgeSec, [0], thresholdSec);
        if (snappedEdge.snapped) {
          preview = trimDragLeft({
            startSec0: snap.startSec0,
            endSec0: snap.endSec0,
            offsetSec0: snap.offsetSec0,
            dSec: dSec + (snappedEdge.value - edgeSec),
            offsetMin: 0,
            offsetMax: bounds.max,
          });
          snapActive = preview.offsetSec === snappedEdge.value;
        }
      }
    } else {
      preview = trimDragRight({
        startSec0: snap.startSec0,
        endSec0: snap.endSec0,
        offsetSec0: snap.offsetSec0,
        dSec,
        totalSec: fullMusicSeconds(),
      });
      if (event.ctrlKey && snap.lanePx > 0) {
        const thresholdSec = SNAP_PX / snap.pxPerSec0;
        const edgeSec = preview.offsetSec + (preview.endSec - preview.startSec);
        const snappedEdge = snapSeconds(edgeSec, [durationSec], thresholdSec);
        if (snappedEdge.snapped) {
          preview = trimDragRight({
            startSec0: snap.startSec0,
            endSec0: snap.endSec0,
            offsetSec0: snap.offsetSec0,
            dSec: dSec + (snappedEdge.value - edgeSec),
            totalSec: fullMusicSeconds(),
          });
          snapActive = preview.offsetSec + (preview.endSec - preview.startSec) === snappedEdge.value;
        }
      }
    }
    setSnapping(snapActive);
    setTrimPreview({ startSec: preview.startSec, endSec: preview.endSec });
    if (snap.side === 'left') {
      setDragOffset(preview.offsetSec - params.musicStartSec);
    }
  };

  const onTrimHandleUp = (event) => {
    const snap = trimDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'trim' || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    trimDragSnapshotRef.current = null;
    setTrimPreview(null);
    setDragOffset(null);
    setSnapping(false);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (!drag.moved) return;
    // Commit the LAST preview (from the snapshot ref), not a recomputation from the event
    const dPx = event.clientX - snap.x0;
    const dSec = pxToSec(dPx, snap.pxPerSec0);
    let preview;
    if (snap.side === 'left') {
      preview = trimDragLeft({
        startSec0: snap.startSec0,
        endSec0: snap.endSec0,
        offsetSec0: snap.offsetSec0,
        dSec,
        offsetMin: offsetBounds().min,
        offsetMax: offsetBounds().max,
      });
    } else {
      preview = trimDragRight({
        startSec0: snap.startSec0,
        endSec0: snap.endSec0,
        offsetSec0: snap.offsetSec0,
        dSec,
        totalSec: fullMusicSeconds(),
      });
    }
    const next = clampTrim({ startSec: preview.startSec, endSec: preview.endSec, totalSec: fullMusicSeconds() });
    commitMusicClip({ trimStartSec: next.startSec, trimEndSec: next.endSec, musicStartSec: preview.offsetSec });
    reloadMusicEngine();
  };

  const onTrimHandleCancel = (event) => {
    const snap = trimDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'trim' || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    trimDragSnapshotRef.current = null;
    setTrimPreview(null);
    setDragOffset(null);
    setSnapping(false);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  return { onTrimHandleDown, onTrimHandleMove, onTrimHandleUp, onTrimHandleCancel };
}
// Music fade handle drag for the Mixer. Pure of React: refs arrive as ref
// objects and every panel-declared value or setter arrives in deps.
export function createFadeDrag(deps) {
  const { fadeDragSnapshotRef, dragRef, musicLaneRef, musicInfo, musicTrim, params,
    fullMusicSeconds, pxPerSec, setFadePreview, setDragOffset, setSnapping,
    commitMusicClip } = deps;

  const onFadeHandleDown = (side) => (event) => {
    if (!musicInfo || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const box = event.currentTarget;
    const lane = musicLaneRef.current;
    if (!lane) return;
    const rect = lane.getBoundingClientRect();
    if (rect.width <= 0) return;
    box.setPointerCapture(event.pointerId);
    const length = musicTrim ? trimmedSeconds(musicTrim.startSec, musicTrim.endSec) : fullMusicSeconds();
    const base = { fadeInSec: params.fadeInSec, fadeOutSec: params.fadeOutSec };
    const lanePps = pxPerSec(rect.width);
    if (lanePps <= 0) return;
    // Snapshot at pointer down
    fadeDragSnapshotRef.current = {
      fadeSec0: side === 'in' ? base.fadeInSec : base.fadeOutSec,
      otherFadeSec: side === 'in' ? base.fadeOutSec : base.fadeInSec,
      clipSec: length,
      x0: event.clientX,
      pxPerSec0: lanePps,
      edge: side,
      pointerId: event.pointerId,
    };
    setFadePreview(base);
    dragRef.current = {
      kind: 'fade',
      side,
      pointerId: event.pointerId,
      moved: false,
    };
  };

  const onFadeHandleMove = (event) => {
    const snap = fadeDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'fade' || drag.pointerId !== event.pointerId) return;
    const dPx = event.clientX - snap.x0;
    const dSec = pxToSec(dPx, snap.pxPerSec0);
    if (Math.abs(dSec) < 0.001) return;
    drag.moved = true;
    const value = fadeDrag({
      edge: snap.edge,
      fadeSec0: snap.fadeSec0,
      dSec,
      clipSec: snap.clipSec,
      otherFadeSec: snap.otherFadeSec,
    });
    if (value === (snap.edge === 'in' ? snap.fadeSec0 : snap.fadeSec0)) return;
    setFadePreview(snap.edge === 'in'
      ? { fadeInSec: value, fadeOutSec: snap.otherFadeSec }
      : { fadeInSec: snap.otherFadeSec, fadeOutSec: value });
  };

  const onFadeHandleUp = (event) => {
    const snap = fadeDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'fade' || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    fadeDragSnapshotRef.current = null;
    setFadePreview(null);
    setDragOffset(null);
    setSnapping(false);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    if (!drag.moved) return;
    // Commit the last preview
    const dPx = event.clientX - snap.x0;
    const dSec = pxToSec(dPx, snap.pxPerSec0);
    const value = fadeDrag({
      edge: snap.edge,
      fadeSec0: snap.fadeSec0,
      dSec,
      clipSec: snap.clipSec,
      otherFadeSec: snap.otherFadeSec,
    });
    commitMusicClip(snap.edge === 'in'
      ? { fadeInSec: value }
      : { fadeOutSec: value });
  };

  const onFadeHandleCancel = (event) => {
    const snap = fadeDragSnapshotRef.current;
    const drag = dragRef.current;
    if (!snap || !drag || drag.kind !== 'fade' || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    fadeDragSnapshotRef.current = null;
    setFadePreview(null);
    setDragOffset(null);
    setSnapping(false);
    const box = event.currentTarget;
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
  };

  return { onFadeHandleDown, onFadeHandleMove, onFadeHandleUp, onFadeHandleCancel };
}
