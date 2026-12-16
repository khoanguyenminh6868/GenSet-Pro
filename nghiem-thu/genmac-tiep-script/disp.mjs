// mọi động cơ trong 2 catalogue genmac: xi lanh + cm3 genmac in, so với dung tích / xi lanh của NCC khác (đọc qua spec-norm) và tờ hãng (NCC engine_maker)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.argv[2] || "/home/user/wt-genmac";
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(R, "web", f)).href);
const C = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const dir = path.join(R, "suppliers", "cn");
const sups = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const role = Object.fromEntries(sups.map((s) => [s.id, s.role]));
const by = new Map(); // key -> [{sid, n, disp, cyl, maker}]
for (const s of sups) {
  let recs; try { recs = C.fromSupplier(s, []); } catch { continue; }
  for (const o of recs) {
    if (o.kind !== "engine") continue;
    const k = C.keyOf(o.model);
    const d = (o.specs || []).filter((x) => x.key === "disp"), cy = (o.specs || []).filter((x) => x.key === "cyl");
    if (!d.length && !cy.length) continue;
    let N = [];
    try { N = SN.normalizeRecord(o, s.specTables?.[o.table]?.rows).filter((r) => r.key === "disp"); } catch {}
    const L = N.map((r) => (r.num != null && r.unit === "L" ? r.num : `?${r.raw?.value ?? ""}`));
    (by.get(k) || by.set(k, []).get(k)).push({ sid: s.id, n: o.n, title: o.title, disp: L, raw: d.map((x) => x.value), cyl: cy.map((x) => x.value), maker: role[s.id] === "engine_maker" });
  }
}
const rows = fs.readFileSync(process.argv[3], "utf8").trim().split("\n").map((l) => l.split("\t"));
const seen = new Set();
const out = [];
for (const [n, title, row] of rows) {
  const c = row.replace(/^\|\s*/, "").split(" | ");
  const [eng, cyl, cm] = n === "5001" ? [c[3], c[5], c[6]] : [c[5], c[6], c[7]];
  const id = `${n}|${eng}|${cyl}|${cm}`;
  if (seen.has(id)) continue;
  seen.add(id);
  const k = C.keyOf(eng), others = (by.get(k) || []).filter((x) => x.sid !== "genmac");
  const mk = others.filter((x) => x.maker), nm = others.filter((x) => !x.maker);
  const fmt = (xs, f) => [...new Set(xs.flatMap((x) => x[f].map(String)))].join(",");
  const tally = (xs, f) => { const m = new Map(); const per = new Map(); for (const x of xs) per.set(x.sid, new Set([...(per.get(x.sid) || []), ...x[f].map(String)])); for (const vs of per.values()) for (const v of vs) m.set(v, (m.get(v) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).map(([v, c]) => `${v}×${c}`).join(" "); };
  out.push([n, title.replace(/^khối \d+: /, "").replace(/ \(\d+Hz\)$/, ""), eng, cyl, cm, `tờ:${fmt(mk, "disp")} xl:${fmt(mk, "cyl")} [${[...new Set(mk.map((x) => `${x.sid}/${x.n}`))].join(" ")}]`, `NCC disp ${tally(nm, "disp")}`, `NCC xl ${tally(nm, "cyl")}`].join("\t"));
}
console.log(out.join("\n"));
