// Pure Mixer canvas drawing. No React, no refs, no DOM beyond the given ctx.
// Identifiers: peaksForRange (waveformPeaks.js), peakWindow (mixLayout.js),
// rulerTicks (mixView.js); everything else (ctx, sizes, info, view, colours,
// trim, offsets, record, entry) arrives as parameters from MixerPanel.jsx.
import { peaksForRange } from './waveformPeaks.js';
import { peakWindow } from './mixLayout.js';
import { rulerTicks } from './mixView.js';

export function drawVoiceLane(ctx, { deviceWidth, deviceHeight, info, viewStart, viewSpan, accent, line, panel }) {
  if (!info) {
    ctx.clearRect(0, 0, deviceWidth, deviceHeight);
    return;
  }
  const centre = deviceHeight / 2;
  ctx.fillStyle = panel;
  ctx.fillRect(0, 0, deviceWidth, deviceHeight);
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(0, centre);
  ctx.lineTo(deviceWidth, centre);
  ctx.stroke();
  // Voice peaks only in the part of the view they occupy (left fraction
  // voiceSec/mixSec of a full view), never stretched over the whole lane.
  const voiceStart = Math.max(viewStart, 0);
  const voiceEnd = Math.min(viewStart + viewSpan, info.total);
  if (viewSpan > 0 && voiceEnd > voiceStart) {
    const x0 = Math.round(((voiceStart - viewStart) / viewSpan) * deviceWidth);
    const voiceWidth = Math.max(1, Math.round(((voiceEnd - voiceStart) / viewSpan) * deviceWidth));
    const { min, max } = peaksForRange(info.peaks, info.samples, voiceStart, voiceEnd, voiceWidth);
    ctx.strokeStyle = accent;
    ctx.beginPath();
    for (let x = 0; x < voiceWidth; x += 1) {
      ctx.moveTo(x0 + x + 0.5, centre - max[x] * centre);
      ctx.lineTo(x0 + x + 0.5, centre - min[x] * centre);
    }
    ctx.stroke();
  }
}

export function drawMusicLane(ctx, { deviceWidth, deviceHeight, info, trim, offsetSec, viewStartSec, viewSpanSec, accent, line, panel }) {
  ctx.clearRect(0, 0, deviceWidth, deviceHeight);
  if (!info) return;
  const centre = deviceHeight / 2;
  ctx.fillStyle = panel;
  ctx.fillRect(0, 0, deviceWidth, deviceHeight);
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(0, centre);
  ctx.lineTo(deviceWidth, centre);
  ctx.stroke();
  const win = peakWindow({
    offsetSec,
    startSec: trim.startSec,
    endSec: trim.endSec,
    durationSec: viewSpanSec,
    rate: info.rate,
    columns: deviceWidth,
  });
  if (!win) return;
  const { min, max } = peaksForRange(info.peaks, info.samples, win.sampleStart, win.sampleEnd, win.width);
  ctx.strokeStyle = accent;
  ctx.beginPath();
  for (let x = 0; x < win.width; x += 1) {
    ctx.moveTo(win.x + x + 0.5, centre - max[x] * centre);
    ctx.lineTo(win.x + x + 0.5, centre - min[x] * centre);
  }
  ctx.stroke();
}

export function drawRuler(ctx, { deviceWidth, deviceHeight, viewStartSec, viewSpanSec, line, muted }) {
  ctx.clearRect(0, 0, deviceWidth, deviceHeight);
  ctx.fillStyle = muted;
  ctx.strokeStyle = line;
  ctx.font = '11px monospace';
  const ticks = rulerTicks({ viewStartSec, viewSpanSec, widthPx: deviceWidth });
  for (const tick of ticks) {
    const x = Math.round(tick.x) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, deviceHeight - 6);
    ctx.lineTo(x, deviceHeight);
    ctx.stroke();
    ctx.fillText(tick.label, x + 3, deviceHeight - 8);
  }
}

export function drawSfxLane(ctx, { deviceWidth, deviceHeight, entry, record, accent, line, panel }) {
  ctx.clearRect(0, 0, deviceWidth, deviceHeight);
  if (!entry) return;
  const centre = deviceHeight / 2;
  ctx.fillStyle = panel;
  ctx.fillRect(0, 0, deviceWidth, deviceHeight);
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(0, centre);
  ctx.lineTo(deviceWidth, centre);
  ctx.stroke();
  const startSample = Math.round(record.trimStartSec * entry.rate);
  const endSample = Math.round(record.trimEndSec * entry.rate);
  const { min, max } = peaksForRange(entry.peaks, entry.channels[0], startSample, endSample, deviceWidth);
  ctx.strokeStyle = accent;
  ctx.beginPath();
  for (let x = 0; x < deviceWidth; x += 1) {
    ctx.moveTo(x + 0.5, centre - max[x] * centre);
    ctx.lineTo(x + 0.5, centre - min[x] * centre);
  }
  ctx.stroke();
}
