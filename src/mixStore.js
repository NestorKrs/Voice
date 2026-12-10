// The saved-mix store: its own IndexedDB database "voice-mix", store "mixes",
// keyed by the project id. Pure factory: the IDB factory is injected, so the
// module has no DOM dependency and can be tested with fakes.

export const MIX_DB = 'voice-mix';
export const MIX_STORE = 'mixes';

const ERR_OPEN = 'Could not open the mix database: ';
const ERR_WRITE = 'Could not save the mix: ';

const errorMessage = (error, fallback) => (error && error.message ? error.message : fallback);

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error(ERR_WRITE + errorMessage(request.error, 'the read failed')));
  });
}

export function createMixStore(idbFactory = globalThis.indexedDB) {
  if (!idbFactory) {
    const unavailable = async () => { throw new Error('IndexedDB is not available.'); };
    return { get: unavailable, put: unavailable, remove: unavailable };
  }

  const open = () => new Promise((resolve, reject) => {
    let request;
    try {
      request = idbFactory.open(MIX_DB, 1);
    } catch (error) {
      reject(new Error(ERR_OPEN + errorMessage(error, 'the database could not be opened')));
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(MIX_STORE)) db.createObjectStore(MIX_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error(ERR_OPEN + errorMessage(request.error, 'the database could not be opened')));
    request.onblocked = () => reject(new Error(ERR_OPEN + 'the database is blocked by another tab'));
  });

  // Commit-safe: resolve on transaction complete, reject on error or abort.
  const run = (mode, action) => open().then((db) => new Promise((resolve, reject) => {
    let tx;
    try {
      tx = db.transaction(MIX_STORE, mode);
    } catch (error) {
      try { db.close(); } catch { /* already closed */ }
      reject(new Error(ERR_WRITE + errorMessage(error, 'the transaction could not start')));
      return;
    }
    let result;
    let request = null;
    try {
      request = action(tx.objectStore(MIX_STORE));
    } catch (error) {
      try { tx.abort(); } catch { /* already aborted */ }
      try { db.close(); } catch { /* already closed */ }
      reject(new Error(ERR_WRITE + errorMessage(error, 'the write failed')));
      return;
    }
    if (request) {
      request.onsuccess = () => { result = request.result; };
      request.onerror = () => reject(new Error(ERR_WRITE + errorMessage(request.error, 'the read failed')));
    }
    tx.oncomplete = () => { try { db.close(); } catch { /* already closed */ } resolve(result); };
    tx.onerror = () => { try { db.close(); } catch { /* already closed */ } reject(new Error(ERR_WRITE + errorMessage(tx.error, 'the transaction failed'))); };
    tx.onabort = () => { try { db.close(); } catch { /* already closed */ } reject(new Error(ERR_WRITE + 'the write was aborted')); };
  }));

  return {
    get: (id) => run('readonly', (store) => store.get(id)),
    put: (id, record) => run('readwrite', (store) => store.put(record, id)),
    remove: (id) => run('readwrite', (store) => store.delete(id)),
  };
}