// Pure, immutable undo/redo history over plain state objects. No React, no audio.

const MAX_PAST = 100;

export function createHistory(initial) {
  return { present: initial, past: [], future: [] };
}

export function push(history, next) {
  if (JSON.stringify(next) === JSON.stringify(history.present)) return history;
  const past = history.past.concat([history.present]);
  return {
    present: next,
    past: past.length > MAX_PAST ? past.slice(past.length - MAX_PAST) : past,
    future: [],
  };
}

export function undo(history) {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    present: previous,
    past: history.past.slice(0, -1),
    future: [history.present].concat(history.future),
  };
}

export function redo(history) {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  return {
    present: next,
    past: history.past.concat([history.present]),
    future: history.future.slice(1),
  };
}

export function canUndo(history) {
  return history.past.length > 0;
}

export function canRedo(history) {
  return history.future.length > 0;
}