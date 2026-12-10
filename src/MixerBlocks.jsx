// Lane of clip blocks over the Mixer voice strip. Pure UI: no engine, no
// audio. Positions come from the parent (percent of the mix); pointer math
// stays here so the drag threshold, clamping and Ctrl snap are testable.

import { useState } from 'react';

const MIN_DRAG_PX = 4;
const MAX_OFFSET_SEC = 600;

const snapTo = (offsetSec, blocks, ctrl) => {
  if (!ctrl) return offsetSec;
  const edges = [0];
  for (const block of blocks) {
    edges.push(block.offsetSec);
    edges.push(block.offsetSec + block.lengthSec);
  }
  let best = offsetSec;
  let bestDistance = Infinity;
  for (const edge of edges) {
    const distance = Math.abs(edge - offsetSec);
    if (distance < bestDistance) { best = edge; bestDistance = distance; }
  }
  return best;
};

export default function MixerBlocks({ blocks = [], mixSec = 0, onMove, onReset }) {
  const [drag, setDrag] = useState(null);

  const lanePxPerSec = (node) => {
    const lane = node && node.closest ? node.closest('.mixer-lane') : null;
    const width = lane ? lane.getBoundingClientRect().width : 0;
    return mixSec > 0 && width > 0 ? width / mixSec : 0;
  };

  const begin = (event, block) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const node = event.currentTarget;
    if (node.setPointerCapture) node.setPointerCapture(event.pointerId);
    setDrag({
      id: block.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      pxPerSec0: lanePxPerSec(node),
      baseOffset: block.offsetSec,
      moved: false,
      offsetSec: block.offsetSec,
    });
  };

  const move = (event, block) => {
    if (!drag || drag.id !== block.id || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < MIN_DRAG_PX) return;
    drag.moved = true;
    const raw = drag.baseOffset + (drag.pxPerSec0 > 0 ? dx / drag.pxPerSec0 : 0);
    const next = Math.min(MAX_OFFSET_SEC, Math.max(0, event.ctrlKey ? snapTo(raw, blocks, true) : raw));
    setDrag((previous) => (previous && previous.id === block.id ? { ...previous, offsetSec: next } : previous));
  };

  const end = (event, block) => {
    if (!drag || drag.id !== block.id || drag.pointerId !== event.pointerId) return;
    if (drag.moved && onMove) onMove(block.id, drag.offsetSec);
    setDrag(null);
  };

  return (
    <div className="mixer-blocks">
      {blocks.map((block) => (
        <div
          key={block.id}
          className={'mixer-block' + (block.overlap ? ' overlapping' : '') + (drag && drag.id === block.id ? ' dragging' : '')}
          style={{ left: block.left + '%', width: block.width + '%' }}
          onPointerDown={(event) => begin(event, block)}
          onPointerMove={(event) => move(event, block)}
          onPointerUp={(event) => end(event, block)}
          onPointerCancel={(event) => end(event, block)}
          onDoubleClick={() => { if (onReset) onReset(block.id); }}
        >
          <span className="mixer-block-label">{block.name}</span>
          {drag && drag.id === block.id ? <span className="mixer-block-readout">{drag.offsetSec.toFixed(2)} s</span> : null}
        </div>
      ))}
    </div>
  );
}