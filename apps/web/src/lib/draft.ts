/**
 * The guest's unfinished request, kept on their own device so that Back, a refresh or the phone
 * dropping the tab doesn't throw it away. IndexedDB, because it holds photos. Deleted once the
 * request is sent, and ignored after a day. Every call fails quietly (private mode, no storage).
 */
const DB = 'painting-quote';
const STORE = 'draft';
const KEY = 'current';
const MAX_AGE_MS = 24 * 3600_000;

function withStore<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const request = run(tx.objectStore(STORE));
      tx.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

export const isFresh = (savedAt: number, now = Date.now()) => now - savedAt < MAX_AGE_MS;

export async function loadDraft<T>(): Promise<T | null> {
  try {
    const row = (await withStore('readonly', (s) => s.get(KEY))) as
      { savedAt: number; data: T } | undefined;
    return row && isFresh(row.savedAt) ? row.data : null;
  } catch {
    return null;
  }
}

export async function saveDraft<T>(data: T): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.put({ savedAt: Date.now(), data }, KEY));
  } catch {
    // The request still works; it just won't survive a refresh.
  }
}

export async function clearDraft(): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.delete(KEY));
  } catch {
    // Nothing to clear.
  }
}
