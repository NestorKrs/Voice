// Peak decoding queue: bounded concurrency, one decode per id, an LRU cache.
// Pure JS, no DOM; decode(entry) is async and returns { peaks, durationSec }.

export function createPeakQueue({ decode, concurrency = 2, capacity = 200 }) {
  const cache = new Map();
  const inflight = new Map();
  const waiting = [];
  let active = 0;

  const trim = () => {
    while (cache.size > capacity) {
      const oldest = cache.keys().next().value;
      cache.delete(oldest);
    }
  };

  const finish = (id, result) => {
    active -= 1;
    const job = inflight.get(id);
    if (!job) return;
    inflight.delete(id);
    cache.delete(id);
    cache.set(id, result);
    trim();
    if (!job.cancelled) for (const cb of job.callbacks) cb(result);
    pump();
  };

  const fail = (id, err) => {
    active -= 1;
    const job = inflight.get(id);
    if (!job) return;
    inflight.delete(id);
    const result = { error: err && err.message ? err.message : String(err) };
    if (!job.cancelled) for (const cb of job.callbacks) cb(result);
    pump();
  };

  const pump = () => {
    while (active < concurrency && waiting.length > 0) {
      const job = waiting.shift();
      if (job.cancelled) continue;
      if (cache.has(job.id)) {
        const cached = cache.get(job.id);
        cache.delete(job.id);
        cache.set(job.id, cached);
        queueMicrotask(() => job.cb(cached));
        continue;
      }
      if (inflight.has(job.id)) {
        inflight.get(job.id).callbacks.push(job.cb);
        continue;
      }
      const callbacks = [job.cb];
      inflight.set(job.id, { callbacks });
      active += 1;
      Promise.resolve()
        .then(() => decode(job.entry))
        .then(
          (result) => finish(job.id, result),
          (err) => fail(job.id, err)
        );
    }
  };

  return {
    request(entry, cb) {
      const id = entry.id;
      const cached = cache.get(id);
      if (cached) {
        cache.delete(id);
        cache.set(id, cached);
        queueMicrotask(() => cb(cached));
        return;
      }
      const running = inflight.get(id);
      if (running) {
        running.callbacks.push(cb);
        return;
      }
      waiting.push({ id, entry, cb, cancelled: false });
      pump();
    },
    cancel(id) {
      const index = waiting.findIndex((job) => job.id === id && !job.cancelled);
      if (index >= 0) {
        waiting.splice(index, 1);
        return;
      }
      const job = inflight.get(id);
      if (job) job.cancelled = true;
    },
    clear() {
      cache.clear();
    },
    size() {
      return cache.size;
    },
  };
}