/* =========================================================
   db.js — التخزين المحلي على الجهاز (IndexedDB)
   البيانات ما بتطلع من الجهاز أبداً.
   ========================================================= */
const DB = (() => {
  const NAME = 'ortho-archive-db', VERSION = 1;
  let db = null;

  function open() {
    if (db) return Promise.resolve(db);
    return new Promise((resolve, reject) => {
      const r = indexedDB.open(NAME, VERSION);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('patients')) d.createObjectStore('patients', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('sessions')) d.createObjectStore('sessions', { keyPath: 'id' }).createIndex('patientId', 'patientId');
        if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', { keyPath: 'key' });
      };
      r.onsuccess = () => { db = r.result; resolve(db); };
      r.onerror = () => reject(r.error);
    });
  }

  /* تنفيذ عملية على مخزن أو أكتر وانتظار انتهائها */
  function run(stores, mode, fn) {
    return open().then(d => new Promise((resolve, reject) => {
      const t = d.transaction(stores, mode);
      let out;
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
      const r = fn(t);
      if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
    }));
  }

  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

  return {
    newId,
    getAll: store => run(store, 'readonly', t => t.objectStore(store).getAll()),
    put: (store, obj) => run(store, 'readwrite', t => t.objectStore(store).put(obj)),
    remove: (store, id) => run(store, 'readwrite', t => t.objectStore(store).delete(id)),

    /* حذف مريض مع كل جلساته */
    removePatient: (id, sessionIds) => run(['patients', 'sessions'], 'readwrite', t => {
      t.objectStore('patients').delete(id);
      sessionIds.forEach(s => t.objectStore('sessions').delete(s));
    }),

    async getSetting(key, def) {
      const r = await run('settings', 'readonly', t => t.objectStore('settings').get(key));
      return r ? r.value : def;
    },
    setSetting: (key, value) => run('settings', 'readwrite', t => t.objectStore('settings').put({ key, value })),

    /* استبدال كل المرضى والجلسات (للاستيراد) */
    replaceAll: (patients, sessions) => run(['patients', 'sessions'], 'readwrite', t => {
      const ps = t.objectStore('patients'), ss = t.objectStore('sessions');
      ps.clear(); ss.clear();
      patients.forEach(p => ps.put(p));
      sessions.forEach(s => ss.put(s));
    })
  };
})();

