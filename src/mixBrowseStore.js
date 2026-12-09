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
  const readRecord = async (id) => {
    const db = await openDatabase(idbFactory);
    return read(db, (os) => os.get(id));
  };
  const writeRecord = async (record) => {
    const db = await openDatabase(idbFactory);
    await write(db, (os, reject) => onRequestError(os.put(record), reject));
  };
  return {
    async get() {
      const record = await readRecord(ROOT_ID);
      if (record === undefined || record === null) return null;
      return {
        handle: record.handle,
        name: record.name,
        expanded: Array.isArray(record.expanded) ? record.expanded.slice() : [],
        scrollTop: typeof record.scrollTop === 'number' && record.scrollTop > 0 ? record.scrollTop : 0,
      };
    },
    async put(handle, name) {
      await writeRecord({ id: ROOT_ID, handle, name, expanded: [], scrollTop: 0 });
    },
    async setFolderState(expanded, scrollTop) {
      const record = await readRecord(ROOT_ID);
      if (record === undefined || record === null) return;
      await writeRecord({
        ...record,
        expanded: Array.isArray(expanded) ? expanded.slice() : [],
        scrollTop: typeof scrollTop === 'number' && scrollTop > 0 ? scrollTop : 0,
      });
    },
    async listRecents() {
      const record = await readRecord('recents');
      if (record === undefined || record === null || !Array.isArray(record.items)) return [];
      return record.items.map((item) => ({ handle: item.handle, name: item.name }));
    },
    async addRecent(handle, name) {
      const db0 = await openDatabase(idbFactory);
      const record = await read(db0, (os) => os.get('recents'));
      const items = record && Array.isArray(record.items) ? record.items : [];
      const next = [{ handle, name }, ...items.filter((item) => item.name !== name)].slice(0, 5);
      await writeRecord({ id: 'recents', items: next });
    },
    async clear() {
      const db = await openDatabase(idbFactory);
      await write(db, (os, reject) => onRequestError(os.delete(ROOT_ID), reject));
    },
  };
}
