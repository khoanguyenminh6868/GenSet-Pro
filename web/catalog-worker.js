// Builds the catalog off the page's thread (index.html catWork), so the page stays usable meanwhile.
// In: { suppliers }. Out: { cat }, or { error }. Then, only if the page takes that catalog, in:
// { save: { key, born } }: it is saved on this device (IndexedDB "genbid-catalog", the schema of index.html catStore)
// for the next reload, if the key names the scripts this worker runs (a page open since before a deployment has the
// older ones).
importScripts("/catalog.js");

// SHA-256 of the two scripts this worker runs, as in the keys of index.html catStore; null when it cannot be told.
const sha = (url) => fetch(url, { cache: "force-cache" })
  .then((r) => { if (!r.ok) throw new Error(url + " " + r.status); return r.arrayBuffer(); })
  .then((b) => crypto.subtle.digest("SHA-256", b))
  .then((d) => [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join(""));
const code = Promise.all([sha("/catalog.js"), sha(self.location.href)]).then((h) => h.join(" "), () => null);

const save = ({ key, born }, cat) => new Promise((done) => {
  try {
    const r = indexedDB.open("genbid-catalog", 1);
    // The page creates the database before a build starts (catStore). Gone now = wiped meanwhile (shim.js, sign-in
    // failed): it is not made again. Made again by another page since: its `born` differs. Either way nothing is saved.
    r.onupgradeneeded = () => r.transaction.abort();
    r.onerror = r.onblocked = (e) => { e.preventDefault(); done(); };
    r.onsuccess = () => {
      const db = r.result;
      db.onversionchange = () => db.close();
      try {
        const t = db.transaction("built", "readwrite"), s = t.objectStore("built"), g = s.get("born");
        g.onsuccess = () => {
          if (g.result !== born) return;
          s.put(cat, "cat");
          s.put(key, "key");
        };
        t.oncomplete = t.onerror = t.onabort = () => { db.close(); done(); };
      } catch { db.close(); done(); }
    };
  } catch { done(); }
});

let built = null;
onmessage = async ({ data }) => {
  if (data.save) {
    // Checked here, not before the reply: a hash that stalls must not hold back a finished build.
    if (built && data.save.key.startsWith((await code) + "\n")) await save(data.save, built);
    return close();
  }
  const C = self.GenbidCatalog;
  try {
    const cat = C.build(data.suppliers);
    // The brand-country and manufacturing-place filters read every row of every model (seconds): computed once, here.
    for (const e of [...cat.engines, ...cat.alternators, ...cat.controllers]) {
      const b = C.brandOf(e);
      e.origin = { brand: b.length ? b : ["?"], made: C.madeOf(e) };
    }
    built = cat;
  } catch (err) {
    postMessage({ error: String(err?.message || err) });
    return close();
  }
  postMessage({ cat: built });
  // A page loaded before this protocol sends `key` and never asks to save: nothing more to do for it.
  if ("key" in data) close();
};
