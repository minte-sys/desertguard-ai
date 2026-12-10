/*
 * DesertGuard AI: local-first storage.
 * Inspections (with photos) and waste reports are kept in IndexedDB on this device.
 * Nothing is uploaded anywhere. If IndexedDB is unavailable (some private-browsing
 * modes) the app falls back to memory and says so; records then last only until
 * the page is closed.
 */
(function (root) {
  const DB_NAME = 'desertguard', DB_VER = 1, STORES = ['inspections', 'reports', 'kv'];
  let db = null, mode = 'none', lastError = null;
  const mem = { inspections: new Map(), reports: new Map(), kv: new Map() };

  function open() {
    return new Promise(resolve => {
      if (!('indexedDB' in root)) { mode = 'memory'; return resolve(mode); }
      let req;
      try { req = indexedDB.open(DB_NAME, DB_VER); } catch (e) { mode = 'memory'; lastError = e; return resolve(mode); }
      req.onupgradeneeded = () => { const d = req.result; STORES.forEach(s => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); }); };
      req.onsuccess = () => { db = req.result; mode = 'indexeddb'; resolve(mode); };
      req.onerror = () => { mode = 'memory'; lastError = req.error; resolve(mode); };
      req.onblocked = () => { mode = 'memory'; resolve(mode); };
    });
  }

  function tx(store, rw, fn) {
    if (mode !== 'indexeddb') return Promise.resolve(fn(null));
    return new Promise((resolve, reject) => {
      let result;
      const t = db.transaction(store, rw);
      const os = t.objectStore(store);
      const r = fn(os);
      if (r && 'onsuccess' in r) r.onsuccess = () => { result = r.result; };
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('Storage transaction aborted'));
    });
  }

  async function put(store, obj) {
    try {
      if (mode !== 'indexeddb') { mem[store].set(obj.id, structuredClone(obj)); return { ok: true, where: 'memory' }; }
      await tx(store, 'readwrite', os => os.put(obj));
      return { ok: true, where: 'device' };
    } catch (e) {
      lastError = e;
      const quota = e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''));
      return { ok: false, error: quota ? 'This phone has run out of storage for DesertGuard. Export and delete old records, then try again.' : 'Could not save on this phone: ' + (e && e.message || 'unknown error') };
    }
  }
  async function all(store) {
    try {
      if (mode !== 'indexeddb') return [...mem[store].values()];
      return (await tx(store, 'readonly', os => os.getAll())) || [];
    } catch (e) { lastError = e; return []; }
  }
  async function get(store, id) {
    try {
      if (mode !== 'indexeddb') return mem[store].get(id) || null;
      return (await tx(store, 'readonly', os => os.get(id))) || null;
    } catch (e) { lastError = e; return null; }
  }
  async function del(store, id) {
    try { if (mode !== 'indexeddb') { mem[store].delete(id); return true; } await tx(store, 'readwrite', os => os.delete(id)); return true; }
    catch (e) { lastError = e; return false; }
  }
  async function estimate() {
    try { if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate(); } catch (e) {}
    return null;
  }
  async function persist() {
    try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) {}
    return false;
  }

  root.DGStore = { open, put, all, get, del, estimate, persist, get mode() { return mode; }, get lastError() { return lastError; } };
})(window);
