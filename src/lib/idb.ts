import type { IdbRecord } from './types';

export const DB_NAME = 'appeal-packet-builder';
export const STORE_NAME = 'originals';

/**
 * Minimal structural type for an IndexedDB factory: the real `indexedDB` and the
 * test mock both satisfy it. Loose member types keep the mock (and the real
 * API's event-request shape) interchangeable.
 */
export interface IdbLike {
  open(name: string): {
    result?: any;
    error?: any;
    onsuccess?: ((ev: any) => void) | null;
    onerror?: ((ev: any) => void) | null;
    onupgradeneeded?: ((ev: any) => void) | null;
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the IDB promise plumbing
   is event-based; the legacy layer (reviewed in #17/#20) is ported as-is. */

export interface IdbLayer {
  available: boolean;
  open(): Promise<any>;
  put(db: any, key: string, value: IdbRecord): Promise<boolean>;
  get(db: any, key: string): Promise<IdbRecord | undefined>;
  del(db: any, key: string): Promise<boolean>;
  clear(db: any): Promise<boolean>;
  withIdb<T>(fn: (db: any) => Promise<T>): Promise<T | undefined>;
}

export function createIdbLayer(indexedDB: IdbLike | undefined | null): IdbLayer {
  const available =
    indexedDB != null && typeof (indexedDB as { open?: unknown }).open === 'function';
  let dbp: Promise<any> | undefined;

  function open(): Promise<any> {
    if (!available) return Promise.reject(Error('IndexedDB unavailable'));
    if (!dbp) {
      dbp = new Promise((res, rej) => {
        const r = indexedDB!.open(DB_NAME);
        r.onupgradeneeded = () => {
          const d = r.result as { objectStoreNames?: { contains(n: string): boolean }; createObjectStore?(n: string): void } | undefined;
          if (d && d.objectStoreNames && !d.objectStoreNames.contains(STORE_NAME)) {
            d.createObjectStore?.(STORE_NAME);
          }
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    }
    return dbp;
  }

  function put(db: any, key: string, value: IdbRecord): Promise<boolean> {
    return new Promise((res, rej) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
  }

  function get(db: any, key: string): Promise<IdbRecord | undefined> {
    return new Promise((res, rej) => {
      const r = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key);
      r.onsuccess = () => res(r.result as IdbRecord | undefined);
      r.onerror = () => rej(r.error);
    });
  }

  function del(db: any, key: string): Promise<boolean> {
    return new Promise((res, rej) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
  }

  function clear(db: any): Promise<boolean> {
    return new Promise((res, rej) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
  }

  /** undefined when IndexedDB is unavailable or the operation failed — callers
      must treat undefined as "could not", never as success (Blancbot, #20). */
  async function withIdb<T>(fn: (db: any) => Promise<T>): Promise<T | undefined> {
    if (!available) return undefined;
    try {
      return await fn(await open());
    } catch {
      return undefined;
    }
  }

  return { available, open, put, get, del, clear, withIdb };
}