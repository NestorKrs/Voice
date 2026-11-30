import { MAX_PROJECTS, normalizeList } from './projectHistory.js';

const DB_NAME = 'voice-projects';
const DB_VERSION = 1;
const STORE_NAME = 'projects';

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

function putRecord(os, record, reject) {
  const put = os.put(record);
  onRequestError(put, reject);
  put.onsuccess = () => {
    const all = os.getAll();
    onRequestError(all, reject);
    all.onsuccess = () => {
      const records = all.result || [];
      if (records.length <= MAX_PROJECTS) return;
      const oldest = records.slice().sort((a, b) => a.lastUsedAt - b.lastUsedAt)
        .slice(0, records.length - MAX_PROJECTS);
      for (const item of oldest) onRequestError(os.delete(item.id), reject);
    };
  };
}

export function createProjectStore(idbFactory = globalThis.indexedDB) {
  return {
    async list() {
      const db = await openDatabase(idbFactory);
      const records = await read(db, (os) => os.getAll());
      return normalizeList((records || []).slice().sort((a, b) => b.lastUsedAt - a.lastUsedAt));
    },
    async get(id) {
      const db = await openDatabase(idbFactory);
      const record = await read(db, (os) => os.get(id));
      return record === undefined ? null : record;
    },
    async put(record) {
      const db = await openDatabase(idbFactory);
      await write(db, (os, reject) => putRecord(os, record, reject));
    },
    async remove(id) {
      const db = await openDatabase(idbFactory);
      await write(db, (os, reject) => onRequestError(os.delete(id), reject));
    },
    async clear() {
      const db = await openDatabase(idbFactory);
      await write(db, (os, reject) => onRequestError(os.clear(), reject));
    },
  };
}
