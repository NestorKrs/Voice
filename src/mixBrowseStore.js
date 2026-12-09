// IndexedDB store for the remembered Mixer folder root handle.
// Mirrors src/projectStore.js: injected factory, a write resolves only
// when the transaction completes, failures keep their exact message.
const DB_NAME = 'voice-mixer-browser';
const DB_VERSION = 1;
const STORE_NAME = 'roots';
const ROOT_ID = 'root';

function openDatabase(idbFactory) {
  return new Promise((resolve, reject) => {
    if (!idbFactory || typeof idbFactory.open !== 'function') {
      reject(new Error('IndexedDB unavailable: no indexedDB factory'));
      return;
    }
    const request = idbFactory.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('IndexedDB unavailable: '
      + (request.error && request.error.message ? request.error.message : 'open request failed')));
    request.onblocked = () => reject(new Error('IndexedDB blocked'));
  });
}

function onRequestError(request, reject) {
  request.onerror = () => reject(request.error || new Error('IndexedDB request failed'));
}

function read(db, issue) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = issue(tx.objectStore(STORE_NAME));
    request.onsuccess = () => resolve(request.result);
    onRequestError(request, reject);
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

function write(db, issue) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const os = tx.objectStore(STORE_NAME);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    issue(os, reject);
  });
}

export function createBrowseStore(options = {}) {
  const idbFactory = options && options.idb !== undefined ? options.idb : globalThis.indexedDB;
  return {
    async get() {
      const db = await openDatabase(idbFactory);
      const record = await read(db, (os) => os.get(ROOT_ID));
      if (record === undefined || record === null) return null;
      return { handle: record.handle, name: record.name };
    },
    async put(handle, name) {
      const db = await openDatabase(idbFactory);
      await write(db, (os, reject) => onRequestError(os.put({ id: ROOT_ID, handle, name }), reject));
    },
    async clear() {
      const db = await openDatabase(idbFactory);
      await write(db, (os, reject) => onRequestError(os.delete(ROOT_ID), reject));
    },
  };
}
