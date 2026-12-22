// Minimal in-memory IndexedDB mock for the Node test suites.
// Dispatches events on the real event loop (setTimeout) so promise-based
// app code resolves like it would in a browser. Not a full IDB
// implementation: only open / upgrade / transaction / put / get / delete /
// clear are covered, which is all the app uses.
'use strict';

function createIdbMock() {
  const dbs = new Map();

  const defer = fn => setTimeout(fn, 0);
  const req = () => ({ result: undefined, error: null, onsuccess: null, onerror: null, onupgradeneeded: null });

  function makeStore(map) {
    return {
      put(value, key) {
        const r = req();
        defer(() => { map.set(key, value); if (r.onsuccess) r.onsuccess({ target: r }); });
        return r;
      },
      get(key) {
        const r = req();
        defer(() => { r.result = map.has(key) ? map.get(key) : undefined; if (r.onsuccess) r.onsuccess({ target: r }); });
        return r;
      },
      delete(key) {
        const r = req();
        defer(() => { map.delete(key); if (r.onsuccess) r.onsuccess({ target: r }); });
        return r;
      },
      clear() {
        const r = req();
        defer(() => { map.clear(); if (r.onsuccess) r.onsuccess({ target: r }); });
        return r;
      },
    };
  }

  function newDb(name) {
    const db = {
      name,
      stores: new Map(),
      objectStoreNames: { contains: n => db.stores.has(n) },
      createObjectStore(n) { if (!db.stores.has(n)) db.stores.set(n, new Map()); },
      transaction(names, mode) {
        const tx = { oncomplete: null, onerror: null, abort() {} };
        tx.objectStore = n => {
          if (!db.stores.has(n)) throw Error('NoSuchStoreError: ' + n);
          return makeStore(db.stores.get(n));
        };
        // Nested defer: every op scheduled during this transaction's
        // lifetime runs first, then oncomplete fires.
        defer(() => defer(() => { if (tx.oncomplete) tx.oncomplete(); }));
        return tx;
      },
    };
    return db;
  }

  const indexedDB = {
    open(name) {
      const r = req();
      defer(() => {
        let db = dbs.get(name);
        let fresh = false;
        if (!db) { db = newDb(name); dbs.set(name, db); fresh = true; }
        r.result = db; // result is set before upgradeneeded, like real IDB
        if (fresh && r.onupgradeneeded) r.onupgradeneeded({ target: r });
        if (r.onsuccess) r.onsuccess({ target: r });
      });
      return r;
    },
    deleteDatabase(name) {
      const r = req();
      defer(() => { dbs.delete(name); if (r.onsuccess) r.onsuccess({ target: r }); });
      return r;
    },
  };

  return {
    indexedDB,
    // Test inspection helpers: synchronous access to the backing maps.
    raw(dbName, storeName) {
      const db = dbs.get(dbName);
      if (!db || !db.stores.has(storeName)) return new Map();
      return db.stores.get(storeName);
    },
    has(dbName, storeName) {
      const db = dbs.get(dbName);
      return !!db && db.stores.has(storeName);
    },
  };
}

module.exports = { createIdbMock };