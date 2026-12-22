// Minimal in-memory IndexedDB mock for the Vitest suites — a faithful
// TypeScript port of the former legacy suite's idb-mock.cjs (the legacy app and
// its node suites were removed under the issue #23 acceptance). Same semantics: events are
// dispatched on the real event loop (setTimeout) so promise-based app code
// resolves like it would in a browser. The nested defer makes every op
// scheduled during a transaction's lifetime run before tx.oncomplete fires.
// Not a full IDB implementation: only open / upgrade / transaction / put /
// get / delete / clear are covered, which is all the app uses.
import type { IdbLike } from '../lib/idb';

export interface IdbMockReq {
  result?: any;
  error?: any;
  onsuccess?: ((ev: any) => void) | null;
  onerror?: ((ev: any) => void) | null;
  onupgradeneeded?: ((ev: any) => void) | null;
}

export interface IdbMock {
  indexedDB: IdbLike;
  /** Synchronous inspection helper: the backing record map. */
  raw(dbName: string, storeName: string): Map<string, { sha256: string; base64: string }>;
  has(dbName: string, storeName: string): boolean;
}

type AnyMap = Map<string, any>;

export function createIdbMock(): IdbMock {
  const dbs = new Map<string, { stores: Map<string, AnyMap> }>();

  const defer = (fn: () => void) => setTimeout(fn, 0);
  const req = (): IdbMockReq => ({
    result: undefined,
    error: null,
    onsuccess: null,
    onerror: null,
    onupgradeneeded: null,
  });

  function makeStore(map: AnyMap) {
    return {
      put(value: any, key: string) {
        const r = req();
        defer(() => {
          map.set(key, value);
          if (r.onsuccess) r.onsuccess({ target: r });
        });
        return r;
      },
      get(key: string) {
        const r = req();
        defer(() => {
          r.result = map.has(key) ? map.get(key) : undefined;
          if (r.onsuccess) r.onsuccess({ target: r });
        });
        return r;
      },
      delete(key: string) {
        const r = req();
        defer(() => {
          map.delete(key);
          if (r.onsuccess) r.onsuccess({ target: r });
        });
        return r;
      },
      clear() {
        const r = req();
        defer(() => {
          map.clear();
          if (r.onsuccess) r.onsuccess({ target: r });
        });
        return r;
      },
    };
  }

  function newDb(name: string) {
    const db = {
      name,
      stores: new Map<string, AnyMap>(),
      objectStoreNames: { contains: (n: string) => db.stores.has(n) },
      createObjectStore(n: string) {
        if (!db.stores.has(n)) db.stores.set(n, new Map());
      },
      transaction(_names: string, _mode: string) {
        const tx: { oncomplete: (() => void) | null; onerror: (() => void) | null; abort(): void; objectStore: (n: string) => any } = {
          oncomplete: null,
          onerror: null,
          abort() {},
          objectStore: (n: string) => {
            const map = db.stores.get(n);
            if (!map) throw Error('NoSuchStoreError: ' + n);
            return makeStore(map);
          },
        };
        // Nested defer: every op scheduled during this transaction's lifetime
        // runs first, then oncomplete fires.
        defer(() => defer(() => {
          if (tx.oncomplete) tx.oncomplete();
        }));
        return tx;
      },
    };
    return db;
  }

  const indexedDB = {
    open(name: string) {
      const r = req();
      defer(() => {
        let db = dbs.get(name);
        let fresh = false;
        if (!db) {
          db = newDb(name);
          dbs.set(name, db);
          fresh = true;
        }
        r.result = db; // result is set before upgradeneeded, like real IDB
        if (fresh && r.onupgradeneeded) r.onupgradeneeded({ target: r });
        if (r.onsuccess) r.onsuccess({ target: r });
      });
      return r;
    },
    deleteDatabase(name: string) {
      const r = req();
      defer(() => {
        dbs.delete(name);
        if (r.onsuccess) r.onsuccess({ target: r });
      });
      return r;
    },
  };

  return {
    indexedDB,
    raw(dbName, storeName) {
      const db = dbs.get(dbName);
      const map = db ? db.stores.get(storeName) : undefined;
      return (map ?? new Map()) as Map<string, { sha256: string; base64: string }>;
    },
    has(dbName, storeName) {
      const db = dbs.get(dbName);
      return !!db && db.stores.has(storeName);
    },
  };
}