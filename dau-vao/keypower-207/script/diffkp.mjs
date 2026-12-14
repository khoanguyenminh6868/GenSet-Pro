// So trước ↔ sau keypower.json: bảng / nguồn cũ theo nội dung, bản ghi fromSupplier theo nội dung (bỏ table).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [REPO, BEFORE, AFTER] = process.argv.slice(2);
await import(pathToFileURL(path.join(REPO, "web/catalog.js")).href);
const C = globalThis.GenbidCatalog;
const a = JSON.parse(fs.readFileSync(BEFORE, "utf8")), b = JSON.parse(fs.readFileSync(AFTER, "utf8"));
const tk = (t) => JSON.stringify(t), byN = (l) => new Map(l.map((x) => [x.n, x]));
const ta = byN(a.specTables), tb = byN(b.specTables), sa = byN(a.sources), sb = byN(b.sources);
let tChanged = 0, tLost = 0, sChanged = 0, sLost = 0;
for (const [n, t] of ta) { if (!tb.has(n)) tLost++; else if (tk(t) !== tk(tb.get(n))) tChanged++; }
for (const [n, s] of sa) { if (!sb.has(n)) sLost++; else if (tk(s) !== tk(sb.get(n))) sChanged++; }
const newT = [...tb.keys()].filter((n) => !ta.has(n));
console.log({ tablesBefore: ta.size, tablesAfter: tb.size, tChanged, tLost, sChanged, sLost, newTables: newT.length, newRange: [Math.min(...newT), Math.max(...newT)] });
for (const k of Object.keys(a)) if (!["specTables", "sources"].includes(k) && tk(a[k]) !== tk(b[k])) console.log("khác ngoài bảng:", k);
const rk = (r) => { const { table, ...x } = r; return JSON.stringify(x); };
const ra = C.fromSupplier(a, []), rb = C.fromSupplier(b, []);
const cnt = (l) => { const m = new Map(); for (const r of l) m.set(rk(r), (m.get(rk(r)) || 0) + 1); return m; };
const ma = cnt(ra), mb = cnt(rb);
let lost = 0, added = 0; const lostEx = [];
for (const [k, v] of ma) { const d = v - (mb.get(k) || 0); if (d > 0) { lost += d; if (lostEx.length < 5) lostEx.push(k.slice(0, 300)); } }
for (const [k, v] of mb) { const d = v - (ma.get(k) || 0); if (d > 0) added += d; }
const addedN = rb.filter((r) => !ma.has(rk(r))).map((r) => r.n);
console.log({ recBefore: ra.length, recAfter: rb.length, lost, added, addedOutsideNew: addedN.filter((n) => ta.has(n)).length });
if (lostEx.length) console.log(lostEx.join("\n"));
