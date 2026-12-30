/**
 * The guest's unfinished request, kept on their own device so that Back, a refresh or the phone
 * dropping the tab doesn't throw it away. IndexedDB, because it holds photos. Deleted once the
 * request is sent (what was sent is then kept for the last screen), and ignored after a day. Every call fails quietly (private mode, no storage).
 */
const DB = 'painting-quote';
const STORE = 'draft';
const KEY = 'current';
/** What was just sent, so a reload of the last screen doesn't lose the WhatsApp message. */
const SENT = 'sent';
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

async function load<T>(key: string): Promise<T | null> {
  try {
    const row = (await withStore('readonly', (s) => s.get(key))) as
      { savedAt: number; data: T } | undefined;
    return row && isFresh(row.savedAt) ? row.data : null;
  } catch {
    return null;
  }
}

async function save<T>(key: string, data: T): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.put({ savedAt: Date.now(), data }, key));
  } catch {
    // The request still works; it just won't survive a refresh.
  }
}

async function clear(key: string): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.delete(key));
  } catch {
    // Nothing to clear.
  }
}

export const loadDraft = <T>() => load<T>(KEY);
export const saveDraft = <T>(data: T) => save(KEY, data);
export const clearDraft = () => clear(KEY);
export const loadSent = <T>() => load<T>(SENT);
export const saveSent = <T>(data: T) => save(SENT, data);
export const clearSent = () => clear(SENT);
