// So trước ↔ sau THEO NỘI DUNG (không theo vị trí bảng) cho mọi NCC: bản ghi fromSupplier + dòng bảng thô.
// node chk6.mjs <wt trước> <wt sau>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [A, B] = process.argv.slice(2);
await import(pathToFileURL(path.join(B, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const load = (wt) => { const m = new Map(); const d = path.join(wt, "suppliers", "cn"); for (const f of fs.readdirSync(d).filter((x) => x.endsWith(".json"))) m.set(f, JSON.parse(fs.readFileSync(path.join(d, f), "utf8"))); return m; };
const SA = load(A), SB = load(B);
const stable = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
let nccChanged = 0;
const res = [];
for (const f of new Set([...SA.keys(), ...SB.keys()])) {
  const a = SA.get(f), b = SB.get(f);
  if (!a || !b) { res.push(`${f}: ${a ? "XOÁ" : "MỚI"}`); continue; }
  if (stable(a) === stable(b)) continue;
  nccChanged++;
  // bảng thô: multiset các dòng (header + rows) không kể n / title
  const rowsOf = (S) => { const m = new Map(); for (const t of S.specTables || []) for (const r of t.rows || []) m.set(r, (m.get(r) || 0) + 1); return m; };
  const ra = rowsOf(a), rb = rowsOf(b);
  let lost = 0, gained = 0; const lostRows = [];
  for (const [r, c] of ra) { const d = c - (rb.get(r) || 0); if (d > 0) { lost += d; lostRows.push(r); } }
  for (const [r, c] of rb) { const d = c - (ra.get(r) || 0); if (d > 0) gained += d; }
  // trường ngoài specTables
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const other = [...keys].filter((k) => k !== "specTables" && stable(a[k]) !== stable(b[k]));
  // bản ghi
  const recKey = (o) => stable({ ...o, n: undefined, line: undefined });
  const ma = new Map(), mb = new Map();
  for (const o of C.fromSupplier(a)) ma.set(recKey(o), (ma.get(recKey(o)) || 0) + 1);
  for (const o of C.fromSupplier(b)) mb.set(recKey(o), (mb.get(recKey(o)) || 0) + 1);
  let rl = 0, rg = 0; const lostRecs = [];
  for (const [k, c] of ma) { const d = c - (mb.get(k) || 0); if (d > 0) { rl += d; lostRecs.push(k); } }
  for (const [k, c] of mb) { const d = c - (ma.get(k) || 0); if (d > 0) rg += d; }
  res.push(`${f}: bảng ${a.specTables?.length}→${b.specTables?.length}; dòng thô mất ${lost} thêm ${gained}; bản ghi (fromSupplier) cũ không còn y hệt ${rl}, mới ${rg}; trường khác đổi: [${other.join(",")}]`);
  if (process.env.SHOW) { for (const r of lostRows.slice(0, 200)) console.log("MẤT DÒNG", r); }
}
console.log("NCC đổi:", nccChanged);
console.log(res.join("\n"));
