// A tiny external store for the player progress ({ position, duration }).
// The engine reports about 4 times a second while a chunk plays; writing
// every report here lets the seek bar and the active chunk row update
// without re-rendering App. Pure: no React, no DOM, no module-level state.
export function createProgressStore(initial = {}) {
  const finiteOr = (value, fallback) => (Number.isFinite(value) ? value : fallback);
  let snapshot = {
    position: finiteOr(initial.position, 0),
    duration: finiteOr(initial.duration, 0),
  };
  const listeners = [];

  const get = () => snapshot;

  const set = (next) => {
    if (!next) return;
    // A non-finite field keeps its last good value instead of poisoning
    // the snapshot (audio metadata can be NaN while a chunk loads).
    const position = finiteOr(next.position, snapshot.position);
    const duration = finiteOr(next.duration, snapshot.duration);
    if (position === snapshot.position && duration === snapshot.duration) return;
    snapshot = { position, duration };
    const current = [...listeners];
    for (const listener of current) listener();
  };

  const subscribe = (listener) => {
    listeners.push(listener);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      const at = listeners.indexOf(listener);
      if (at !== -1) listeners.splice(at, 1);
    };
  };

  return { get, set, subscribe };
}
