// Builds the catalog off the page's thread (index.html catWork), so the page stays usable meanwhile.
// In: { suppliers, stamps, code }. Out: { cat }, or { error }. Then, only if the page takes that catalog, in:
// { save: { key, born } }: it is saved on this device (IndexedDB "genbid-catalog", the schema of index.html catStore)
// for the next reload, if the key names the scripts this worker runs (a page open since before a deployment has the
// older ones).
// Beside the catalog, the reading of each supplier (GenbidCatalog.readsOf; danh-muc-nhanh, Khoa 01/12/2026) is kept in
// the same store under "r:<id>" as { k, r }, k = the hashes of both scripts + "\n" + id + " " + updated_at. A build reads
// again only the suppliers whose k differs (changed, new, or other code): one supplier changed is seconds, not the whole
// catalog. `stamps` (updated_at of each supplier, as catSig) and `code` (the scripts' part of the page's key) come from
// the page; without them (an older page) nothing of this is read or saved.
importScripts("/catalog.js");
// Chỉ mục tab Tổ máy (GenbidToMay.indexOf; tang-toc-to-may Q1, điều phối 12/12/2026): dựng ở đây ngay sau danh mục, gửi và lưu CÙNG
// danh mục (cat.gsRows, một structured clone nên `uses` của dòng vẫn là chính object của danh mục) kèm băm to-may.js đã dựng nó
// (cat.gsCode). Trang chỉ dùng khi băm = to-may.js của chính trang, không thì dựng lại như cũ. Không nạp được thì danh mục như trước.
try { importScripts("/to-may.js"); } catch {}
// Khoá lọc tab Động cơ (loc-dong-co, Khoa 14/12/2026; web/loc-dong-co.js đọc số / thang khí thải bằng web/spec-norm.js): dựng ở đây
// cùng danh mục (e.lk mỗi động cơ, rỗng thì không có) + băm hai tệp đã dựng nó (cat.lkCode). Trang chỉ dùng khi băm = hai tệp của
// trang (catStore.lk), không thì tự tính như cũ. Không nạp được thì danh mục như trước.
try { importScripts("/spec-norm.js", "/loc-dong-co.js"); } catch {}

// SHA-256 of the two scripts this worker runs, as in the keys of index.html catStore; null when it cannot be told.
const sha = (url, cache = "force-cache") => fetch(url, { cache })
  .then((r) => { if (!r.ok) throw new Error(url + " " + r.status); return r.arrayBuffer(); })
  .then((b) => crypto.subtle.digest("SHA-256", b))
  .then((d) => [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join(""));
const code = Promise.all([sha("/catalog.js"), sha(self.location.href)]).then((h) => h.join(" "), () => null);
const tmCode = self.GenbidToMay?.indexOf ? sha("/to-may.js").catch(() => null) : Promise.resolve(null);
const lkCode = self.GenbidLocDongCo?.keysOf && self.GenbidSpecNorm ? Promise.all([sha("/loc-dong-co.js", "no-cache"), sha("/spec-norm.js", "no-cache")]).then((h) => h.join(" "), () => null) : Promise.resolve(null);
// The hash before a build starts (to read the kept readings): not waited for longer than this.
const CODE_WAIT = 5000;
// Built where used (inside the try of its caller): a worker without IDBKeyRange still builds, as before.
const reads = () => IDBKeyRange.bound("r:", "r:\uffff");

// The database as catStore made it, never created here (gone = wiped: see save). null when it cannot be opened.
const open = () => new Promise((done) => {
  try {
    const r = indexedDB.open("genbid-catalog", 1);
    r.onupgradeneeded = () => r.transaction.abort();
    r.onerror = r.onblocked = (e) => { e.preventDefault(); done(null); };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); done(r.result); };
  } catch { done(null); }
});

// The kept readings: Map id → { k, r }; empty when none can be read.
const kept = () => open().then((db) => new Promise((done) => {
  const out = new Map();
  if (!db) return done(out);
  try {
    const t = db.transaction("built", "readonly"), s = t.objectStore("built"), ks = s.getAllKeys(reads()), vs = s.getAll(reads());
    t.oncomplete = () => {
      db.close();
      ks.result.forEach((key, i) => { const v = vs.result[i]; if (v && typeof v.k === "string") out.set(key.slice(2), v); });
      done(out);
    };
    t.onerror = t.onabort = () => { db.close(); done(new Map()); };
  } catch { db.close(); done(out); }
}));

// Two transactions, the catalog first: the readings are far larger, so a quota that runs out on them must not take the
// catalog with it. A readings transaction that fails leaves the saved catalog as it is; the next build then finds the
// readings missing (or the old ones, whose k differs) and reads those suppliers again.
const saveStep = (db, born, work) => new Promise((done) => {
  try {
    const t = db.transaction("built", "readwrite"), s = t.objectStore("built"), g = s.get("born");
    let ok = false;
    // The page creates the database before a build starts (catStore). Gone now = wiped meanwhile (shim.js, sign-in
    // failed): it is not made again (open). Made again by another page since: its `born` differs. Either way nothing is saved.
    g.onsuccess = () => { if (g.result === born) { work(s); ok = true; } };
    t.oncomplete = () => done(ok);
    t.onerror = t.onabort = () => done(false);
  } catch { done(false); }
});

const save = ({ key, born }, cat, fresh, ids) => open().then(async (db) => {
  if (!db) return;
  try {
    const stored = await saveStep(db, born, (s) => { s.put(cat, "cat"); s.put(key, "key"); });
    // A build without keys (an older page) leaves the kept readings as they are.
    if (!stored || !ids) return;
    await saveStep(db, born, (s) => {
      for (const [id, v] of fresh) s.put(v, "r:" + id);
      // Every other kept reading is dropped: of a supplier no longer loaded (deleted, incomplete), with no tables now, or
      // of older code / versions.
      const all = s.getAllKeys(reads());
      all.onsuccess = () => { for (const k of all.result) if (!ids.has(k.slice(2))) s.delete(k); };
    });
  } finally { db.close(); }
});

// The readings to save: suppliers read anew by this build, with their k; `ids`: the suppliers whose kept reading stands
// after the save (taken from it, or in `fresh`), null for a build without keys.
let built = null, fresh = new Map(), ids = null;
const run = async ({ suppliers, stamps, code: theirs }) => {
  const mine = Array.isArray(stamps) && stamps.length === suppliers.length && theirs
    ? await Promise.race([code, new Promise((r) => setTimeout(() => r(null), CODE_WAIT))]) : null;
  // Only when the page's key names the code this worker runs: a reading kept by other code is not used, none is saved.
  const keyed = mine && mine === theirs ? suppliers.map((s, i) => (s?.id && stamps[i] ? mine + "\n" + s.id + " " + stamps[i] : null)) : null;
  const saved = keyed ? await kept() : new Map();
  const tm = await Promise.race([tmCode, new Promise((r) => setTimeout(() => r(null), CODE_WAIT))]);
  const lk = await Promise.race([lkCode, new Promise((r) => setTimeout(() => r(null), CODE_WAIT))]);
  const make = (useSaved) => {
    const C = self.GenbidCatalog;
    fresh = new Map();
    ids = keyed ? new Set() : null;
    suppliers.forEach((s, i) => {
      const v = useSaved && keyed?.[i] ? saved.get(s.id) : null;
      if (v && v.k === keyed[i] && C.useReads(s, v.r)) ids.add(s.id);
    });
    const cat = C.build(suppliers);
    // The brand-country and manufacturing-place filters read every row of every model (seconds): computed once, here.
    for (const e of [...cat.engines, ...cat.alternators, ...cat.controllers]) {
      const b = C.brandOf(e);
      e.origin = { brand: b.length ? b : ["?"], made: C.madeOf(e) };
    }
    if (lk) {
      try {
        for (const e of cat.engines) { const k = self.GenbidLocDongCo.keysOf(e); if (Object.keys(k).length) e.lk = k; }
        cat.lkCode = lk;
      } catch { for (const e of cat.engines) delete e.lk; }
    }
    if (tm) { cat.gsRows = self.GenbidToMay.indexOf(cat, C.gensetKeyOf); cat.gsCode = tm; }
    if (keyed) suppliers.forEach((s, i) => {
      if (!keyed[i] || ids.has(s.id)) return;
      const r = C.readsOf(s);
      if (r) { fresh.set(s.id, { k: keyed[i], r }); ids.add(s.id); }
    });
    return cat;
  };
  try {
    return make(true);
  } catch (err) {
    if (!saved.size) throw err;
    // A kept reading that breaks the build (damaged): the script loaded anew (its kept readings gone), every supplier
    // read again, and saved over the damaged ones.
    importScripts("/catalog.js");
    saved.clear();
    return make(false);
  }
};

onmessage = async ({ data }) => {
  if (data.save) {
    // Checked here, not before the reply: a hash that stalls must not hold back a finished build.
    if (built && data.save.key.startsWith((await code) + "\n")) await save(data.save, built, fresh, ids);
    return close();
  }
  try {
    built = await run(data);
  } catch (err) {
    postMessage({ error: String(err?.message || err) });
    return close();
  }
  postMessage({ cat: built });
  // A page loaded before this protocol sends `key` and never asks to save: nothing more to do for it.
  if ("key" in data) close();
};
