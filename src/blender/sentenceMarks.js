export async function sentenceMarks(wav, text) {
  const buf = await new Response(wav).arrayBuffer();
  const view = new DataView(buf);
  const sentences = (text.match(/[^.!?]+[.!?]*/g) || []).map((s) => s.trim()).filter(Boolean);
  if (sentences.length < 2 || buf.byteLength < 44) return [];
  const channels = view.getUint16(22, true);
  const rate = view.getUint32(24, true);
  if (view.getUint16(34, true) !== 16) return [];
  let at = 12;
  while (at + 8 <= buf.byteLength && view.getUint32(at) !== 0x64617461) {
    at += 8 + view.getUint32(at + 4, true) + (view.getUint32(at + 4, true) % 2);
  }
  if (at + 8 > buf.byteLength) return [];
  const start = at + 8;
  const frames = Math.floor(Math.min(view.getUint32(at + 4, true), buf.byteLength - start) / (2 * channels));
  const step = Math.round(rate / 100);
  const gaps = [];
  let quietFrom = -1;
  for (let i = 0; i < frames; i += step) {
    let peak = 0;
    for (let j = i; j < Math.min(i + step, frames); j += 1) {
      peak = Math.max(peak, Math.abs(view.getInt16(start + j * 2 * channels, true)));
    }
    if (peak < 600) {
      if (quietFrom < 0) quietFrom = i;
    } else {
      if (quietFrom > 0 && i - quietFrom >= rate * 0.2) gaps.push(i / rate);
      quietFrom = -1;
    }
  }
  const total = sentences.join('').length;
  const duration = frames / rate;
  let done = 0;
  let last = 0;
  return sentences.slice(0, 100).map((sentence, index) => {
    let time = (done / total) * duration;
    done += sentence.length;
    if (index > 0) {
      const near = gaps.filter((g) => g > last).sort((a, b) => Math.abs(a - time) - Math.abs(b - time))[0];
      if (near !== undefined && Math.abs(near - time) < 2) time = near;
    }
    last = time;
    return [Math.round(time * 100) / 100, sentence.split(/\s+/).slice(0, 4).join(' ')];
  });
}