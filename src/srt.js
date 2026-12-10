// SRT building for clip exports. Pure: no DOM, no file writes.

// HH:MM:SS,mmm with milliseconds rounded. Negative or non-finite is zero.
export function formatSrtTime(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value < 0) return '00:00:00,000';
  const totalMs = Math.round(value * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor(totalSec / 60) % 60).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return hh + ':' + mm + ':' + ss + ',' + String(ms).padStart(3, '0');
}

// Builds SRT text from { startSec, endSec, text } items. Empty text and
// end <= start are skipped; the rest are numbered from 1 in input order.
// The input is not modified. Blocks are separated by one blank line and the
// result ends with a single newline; no blocks gives ''.
export function buildSrt(items) {
  if (!Array.isArray(items)) return '';
  const blocks = [];
  let number = 0;
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const start = Number(item.startSec);
    const end = Number(item.endSec);
    const text = typeof item.text === 'string' ? item.text.trim() : '';
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    if (end <= start) continue;
    if (text === '') continue;
    number += 1;
    blocks.push(number + '\n' + formatSrtTime(start) + ' --> ' + formatSrtTime(end) + '\n' + text);
  }
  return blocks.length > 0 ? blocks.join('\n\n') + '\n' : '';
}