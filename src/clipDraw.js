// Pure clip waveform drawing. No React, no refs, no DOM beyond the given ctx.
// Identifiers: peaksForRange (waveformPeaks.js), xAtSample (clipView.js),
// segments + formatTime (clipCuts.js), hasAnyFade (clipFades.js),
// snapToQuiet (clipSnap.js); everything else (ctx, sizes, peaks, samples,
// offsets, view, total, cuts, fades, marker/drag/slice state, rate, colours)
// arrives as parameters from ClipEditor.jsx. `shown` below is snapIf's
// definition (ClipEditor) inlined: shiftDown ? snapToQuiet : sample.
import { peaksForRange } from './waveformPeaks.js';
import { xAtSample } from './clipView.js';
import { segments, formatTime } from './clipCuts.js';
import { hasAnyFade } from './clipFades.js';
import { snapToQuiet } from './clipSnap.js';
import { EDITOR_COLORS } from './editorColors.js';

export function drawWaveform(ctx, { deviceWidth, deviceHeight, peaks, samples, offsets, view, total, cuts, fades, selectedMarker, dragPreview, sliceMode, hoverSample, shiftDown, rate, accent, line, panel }) {
  const centre = deviceHeight / 2;
  const v = view;

  ctx.fillStyle = panel;
  ctx.fillRect(0, 0, deviceWidth, deviceHeight);
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(0, centre);
  ctx.lineTo(deviceWidth, centre);
  ctx.stroke();

  const { min, max } = peaksForRange(peaks, samples, v.start, v.start + v.span, deviceWidth);
  ctx.strokeStyle = accent;
  ctx.beginPath();
  for (let x = 0; x < deviceWidth; x += 1) {
    ctx.moveTo(x + 0.5, centre - max[x] * centre);
    ctx.lineTo(x + 0.5, centre - min[x] * centre);
  }
  ctx.stroke();

  ctx.strokeStyle = line;
  ctx.beginPath();
  for (let i = 1; i < offsets.length; i += 1) {
    const x = xAtSample(v, offsets[i], deviceWidth);
    if (x < 0 || x > deviceWidth) continue;
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, deviceHeight);
  }
  ctx.stroke();

  if (hasAnyFade(fades) && cuts && cuts.total === total) {
    ctx.fillStyle = EDITOR_COLORS.fadeWash;
    ctx.strokeStyle = accent;
    segments(cuts).forEach((clip, i) => {
      const fade = fades[i];
      if (!fade || (fade.inN <= 0 && fade.outN <= 0)) return;
      const x0 = xAtSample(v, clip.start, deviceWidth);
      const x1 = xAtSample(v, clip.end, deviceWidth);
      if (x1 < 0 || x0 > deviceWidth) return;
      if (fade.inN > 0) {
        const xi = xAtSample(v, clip.start + fade.inN, deviceWidth);
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0, deviceHeight);
        ctx.lineTo(xi, 0);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x0, deviceHeight);
        ctx.lineTo(xi, 0);
        ctx.stroke();
      }
      if (fade.outN > 0) {
        const xo = xAtSample(v, clip.end - fade.outN, deviceWidth);
        ctx.beginPath();
        ctx.moveTo(xo, 0);
        ctx.lineTo(x1, 0);
        ctx.lineTo(x1, deviceHeight);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(xo, 0);
        ctx.lineTo(x1, deviceHeight);
        ctx.stroke();
      }
    });
  }

  ctx.font = '11px monospace';
  if (cuts && cuts.total === total && cuts.markers.length > 0) {
    ctx.fillStyle = EDITOR_COLORS.marker;
    ctx.strokeStyle = EDITOR_COLORS.marker;
    ctx.lineWidth = 2;
    cuts.markers.forEach((marker, i) => {
      if (dragPreview && i === dragPreview.index) return;
      const x = xAtSample(v, marker, deviceWidth);
      if (x < 0 || x > deviceWidth) return;
      const selected = i === selectedMarker;
      ctx.strokeStyle = selected ? accent : EDITOR_COLORS.marker;
      ctx.fillStyle = selected ? accent : EDITOR_COLORS.marker;
      ctx.lineWidth = selected ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, deviceHeight);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 5, 0);
      ctx.lineTo(x + 5, 0);
      ctx.lineTo(x, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillText(String(i + 1), x + 4, 20);
    });
    ctx.lineWidth = 1;
  }

  if (dragPreview) {
    const x = xAtSample(v, dragPreview.sample, deviceWidth);
    if (x >= 0 && x <= deviceWidth) {
      ctx.strokeStyle = EDITOR_COLORS.playhead;
      ctx.fillStyle = EDITOR_COLORS.playhead;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, deviceHeight);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x - 5, 0);
      ctx.lineTo(x + 5, 0);
      ctx.lineTo(x, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillText(formatTime(dragPreview.sample, rate), x + 4, 34);
    }
  }

  if (sliceMode && hoverSample !== null) {
    const shown = shiftDown ? snapToQuiet(samples, rate, hoverSample) : hoverSample;
    const x = xAtSample(v, shown, deviceWidth);
    if (x >= 0 && x <= deviceWidth) {
      ctx.strokeStyle = EDITOR_COLORS.playhead;
      ctx.fillStyle = EDITOR_COLORS.playhead;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, deviceHeight);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText(formatTime(shown, rate), x + 4, 34);
    }
  }
}
