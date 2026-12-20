// Shared canvas colours for the clip editor and the Mixer.
// One value per drawing role. The drawing modules receive these as props, so
// the canvas never reads a literal of its own.
// surface: lane and waveform background fill (clipDraw panel, mixerDraw panel).
// frame: centre line, cut lines and ruler ticks (clipDraw line, mixerDraw line).
// grid: ruler background fill (mixerDraw muted, when the ruler is drawn).
// rulerText: ruler tick labels (mixerDraw muted when drawing text).
// wave: waveform and SFX strokes (clipDraw accent, mixerDraw accent).
// waveDim: the wave at 45% alpha, for a dimmed second layer (reserved).
// playhead: drag preview and slice hover line (clipDraw coral, clip editor only).
// marker: cut markers (clipDraw coral, clip editor only).
// selection: selected-clip wash (reserved; the canvas does not paint it).
// fadeLine: fade triangle edge (reserved; the canvas strokes fades with wave).
// text: ruler/marker text colour (reserved; the ruler paints rulerText).
// fadeWash: clip fade triangle wash (clipDraw, clip editor only).
export const EDITOR_COLORS = Object.freeze({
  surface: '#0e1013',
  frame: '#262b32',
  grid: '#262b32',
  rulerText: '#a0a5ac',
  wave: '#4fa9a2',
  waveDim: 'rgba(79, 169, 162, 0.45)',
  playhead: '#ff6f6f',
  marker: '#e9b25f',
  selection: 'rgba(79, 169, 162, 0.18)',
  fadeLine: '#6bd1c8',
  text: '#a0a5ac',
  fadeWash: 'rgba(0, 0, 0, 0.35)',
});