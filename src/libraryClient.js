// The only new network code for the tag library: a single same-origin fetch of
// the static manifest. It never sends a key, headers or credentials, and the
// audio itself is played from an <audio> src, never fetched here.

import { parseManifest } from './libraryModel.js';

// One request per page load, keyed by URL.
const cache = new Map();

export function loadManifest(root, fetchFn) {
  const url = root.replace(/\/$/, '') + '/manifest.json';
  if (cache.has(url)) return cache.get(url);
  const f = fetchFn || ((u) => fetch(u));
  const promise = (async () => {
    let res;
    try {
      res = await f(url);
    } catch {
      return { ok: false, reason: 'Could not reach ' + root + '. If the library is on another domain, that server must allow this page (CORS).' };
    }
    if (!res || !res.ok) {
      const status = res && typeof res.status === 'number' ? res.status : 0;
      return { ok: false, reason: 'Samples not found (HTTP ' + status + ') at ' + url + '.' };
    }
    let obj;
    try {
      obj = await res.json();
    } catch {
      return { ok: false, reason: 'Could not read the samples manifest.' };
    }
    return parseManifest(obj);
  })();
  cache.set(url, promise);
  return promise;
}