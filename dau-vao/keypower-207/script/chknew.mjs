import fs from "node:fs"; import { pathToFileURL } from "node:url";
const R = process.argv[2], LO = +process.argv[3];
await import(pathToFileURL(R + "/web/catalog.js").href); const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(R + "/suppliers/cn/keypower.json","utf8"));
const page = new Map(); for (const x of s.sources) { const m = String(x.url).match(/_(p\d+)\.html$/); if (m) page.set(m[1], s.specTables.find(t=>t.n===x.n)); }
const get = (t, re) => { for (const r of t.rows) { const m = String(r).match(re); if (m) return m[1].trim(); } return null; };
let ok = 0; const bad = [];
for (const r of C.fromSupplier(s, []).filter(r => r.n >= LO && r.n < 2000)) {
  const src = s.sources.find(x=>x.n===r.n), md = fs.readFileSync(R + "/suppliers/" + src.file, "utf8");
  const pid = md.match(/^From: .*_(p\d+)\.html$/m)[1], t = page.get(pid);
  const pm = get(t, /^Model:\s*(.+)$/), pe = get(t, /^Engine Model:\s*(.+)$/), ph = get(t, /^Frequency:\s*(\d+)/);
  const sq = (x) => String(x).replace(/\s+/g, "").toUpperCase();
  const e = r.engine ?? r.model;
  if (sq(r.genset) === sq(pm) && String(r.freq) === ph && (sq(e) === sq(pe))) ok++; else bad.push(`${r.n} ${pid}: ${r.genset}/${e}/${r.freq} ↔ ${pm}/${pe}/${ph}`);
}
console.log({ ok, bad: bad.length }); console.log(bad.join("\n"));
