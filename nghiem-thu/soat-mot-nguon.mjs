// node mot-nguon.mjs <cây cũ> <cây mới> <ly-do.tsv> <out-prefix> <regex nhận tờ mới: "supplier:lo-hi">
// Với mỗi dòng "LOẠI MỚI" / "MỞ LOẠI" (từ ly-do-so.mjs): khoá động cơ + cờ loại (cyl / disp / maxDisp / compr) → ai ghi thông số đó cho khoá, ở cây cũ và cây mới.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [OLD, NEW, TSV, PFX, NEWSRC] = process.argv.slice(2).map((x, i) => (i < 2 ? path.resolve(x) : x));
const [newSup, rng] = NEWSRC.split(":"), [lo, hi] = rng.split("-").map(Number);
const N = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const FIELD = { cyl: ["cyl"], disp: ["disp"], maxDisp: ["disp"], compr: ["compr"], fuel: ["fuel"], fuel50: ["fuel50"], fuel75: ["fuel75"] };
const lines = fs.readFileSync(TSV, "utf8").split("\n").slice(1).map((l) => l.split("\t")).filter((r) => /^(LOẠI MỚI|MỞ LOẠI)/.test(r[1]));
const need = new Map(); // engineKey → Set(field)
for (const r of lines) for (const f of ((/^MỞ/.test(r[1]) ? r[4] : r[5]) || "").split("+")) if (FIELD[f]) { const k = N(r[3]); if (!need.has(k)) need.set(k, new Set()); for (const sp of FIELD[f]) need.get(k).add(sp); }
const index = async (dir) => {
  const { loadSide } = await import(pathToFileURL(path.join(dir, "suppliers/spec-diff.mjs")).href);
  const side = loadSide(dir), m = new Map();
  for (const s of side.S) for (const r of side.C.fromSupplier(s)) {
    if (r.kind !== "engine") continue;
    const k = N(r.model); if (!need.has(k)) continue;
    for (const sp of r.specs || []) if (need.get(k).has(sp.key)) {
      const kk = k + "|" + sp.key; if (!m.has(kk)) m.set(kk, new Map());
      const src = `${s.id}#${r.n}`, isNew = s.id === newSup && r.n >= lo && r.n <= hi;
      const o = m.get(kk); if (!o.has(src)) o.set(src, { v: new Set(), isNew }); o.get(src).v.add(String(sp.value).trim());
    }
  }
  return m;
};
const a = await index(OLD), b = await index(NEW);
const cls = {}, rows = [["khoá động cơ", "thông số", "nguồn cũ (NCC#n: giá trị)", "nguồn mới (NCC#n: giá trị)", "tờ mới ghi", "phân loại", "số dòng LOẠI MỚI / MỞ LOẠI", "lượt (đếm)"]];
const cnt = new Map();
for (const r of lines) for (const f of ((/^MỞ/.test(r[1]) ? r[4] : r[5]) || "").split("+")) if (FIELD[f]) for (const sp of FIELD[f]) { const k = N(r[3]) + "|" + sp, c = cnt.get(k) || { n: 0, ids: new Set(), kinds: new Set() }; c.n++; c.ids.add(r[0]); c.kinds.add(r[1]); cnt.set(k, c); }
const fmt = (m) => (m ? [...m].map(([s, o]) => `${s}: ${[...o.v].join("/")}`).join("; ") : "(không)");
for (const [k, c] of [...cnt].sort((x, y) => y[1].n - x[1].n)) {
  const mo = a.get(k), mn = b.get(k);
  const oldN = mo ? mo.size : 0, newOnly = mn ? [...mn].filter(([, o]) => o.isNew) : [], oldInNew = mn ? [...mn].filter(([, o]) => !o.isNew) : [];
  const vals = (arr) => new Set(arr.flatMap(([, o]) => [...o.v]));
  let cl;
  if (!newOnly.length) cl = "tờ mới KHÔNG ghi (giá trị loại từ nguồn khác / luật khác)";
  else if (oldInNew.length === 0) cl = "CHỈ MỘT NGUỒN: chỉ tờ mới ghi" + (newOnly.length > 1 ? ` (${newOnly.length} tờ mới cùng khoá)` : "");
  else if ([...vals(newOnly)].every((v) => vals(oldInNew).has(v))) cl = `nguồn cũ (${oldInNew.length}) đã ghi cùng giá trị; tờ mới trùng`;
  else cl = `tờ mới KHÁC nguồn cũ (${oldInNew.length} nguồn cũ ghi giá trị khác)`;
  cls[cl.replace(/\(\d+.*?\)/g, "(n)")] = (cls[cl.replace(/\(\d+.*?\)/g, "(n)")] || 0) + c.n;
  rows.push([k.split("|")[0], k.split("|")[1], fmt(mo), fmt(mn), newOnly.map(([s, o]) => `${s}: ${[...o.v].join("/")}`).join("; "), cl, c.n, c.ids.size]);
}
fs.writeFileSync(PFX + "-mot-nguon.tsv", rows.map((r) => r.join("\t")).join("\n"));
console.log("khoá×thông số:", cnt.size, "; dòng LOẠI MỚI/MỞ LOẠI × cờ:", [...cnt.values()].reduce((s, c) => s + c.n, 0));
for (const [k, v] of Object.entries(cls).sort((x, y) => y[1] - x[1])) console.log(String(v).padStart(6), k);
