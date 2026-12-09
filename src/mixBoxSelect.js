// Box-select geometry for the Mixer SFX/music lanes. Pure maths: a box is
// { left, right, top, bottom } in one unit per axis (the panel uses percent
// for x and client pixels for y), and a clip is the same shape.
export function normalizedBox(x0, y0, x1, y1) {
  return {
    left: Math.min(x0, x1),
    right: Math.max(x0, x1),
    top: Math.min(y0, y1),
    bottom: Math.max(y0, y1),
  };
}

export function rectsOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
