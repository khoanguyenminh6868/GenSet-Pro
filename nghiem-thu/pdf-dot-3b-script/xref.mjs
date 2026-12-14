// node xref.mjs <wt> <out.json> [skipId...] — với mỗi mã động cơ (C.keyOf): NCC khác ghi số xi lanh / dung tích (L) / nòng × hành
// trình gì (giá trị nguyên văn + số chuẩn hoá). Dùng để kiểm chéo ô OCR.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, out, ...skip] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const X = {};
const add = (k, f, v, id, raw) => {
  if (v == null || Number.isNaN(v)) return;
  const e = (X[k] ||= { model: null, cyl: {}, disp: {}, bore: {}, gov: {}, gens: {} });
  ((e[f][v] ||= []).includes(id)) || e[f][v].push(id);
};
for (const f of fs.readdirSync(path.join(wt, "suppliers", "cn"))) {
  const id = f.replace(/\.json$/, "");
  if (skip.includes(id)) continue;
  const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", f), "utf8"));
  let recs;
  try { recs = C.fromSupplier(S, []); } catch { continue; }
  for (const o of recs) {
    if (o.kind !== "engine" || !o.model) continue;
    const k = C.keyOf(o.model);
    (X[k] ||= { model: o.model, cyl: {}, disp: {}, bore: {}, gov: {}, gens: {} }).model ||= o.model;
    X[k].gens[id] = (X[k].gens[id] || 0) + 1;
    for (const s of o.specs || []) {
      const v = String(s.value);
      if (s.key === "cyl") { const m = v.match(/(\d+)/); if (m) add(k, "cyl", +m[1], id); }
      if (s.key === "disp") {
        const m = v.replace(",", ".").match(/(\d+(?:\.\d+)?)/);
        if (!m) continue;
        let x = +m[1];
        if (/cc|cm|ml/i.test(v + (s.unitCell || "") + s.label) || x > 200) x = x / 1000;
        add(k, "disp", Math.round(x * 100) / 100, id);
      }
      if (s.key === "gov") { const g = /electr|ecu|eup|elec/i.test(v) ? "electronic" : /mech/i.test(v) ? "mechanical" : null; if (g) add(k, "gov", g, id); }
      if (s.key === "bore") { const m = v.match(/(\d+(?:\.\d+)?)\s*[x×*X\/]\s*(\d+(?:\.\d+)?)/); if (m) add(k, "bore", `${+m[1]}x${+m[2]}`, id); }
    }
  }
}
fs.writeFileSync(out, JSON.stringify(X));
console.log(Object.keys(X).length, "mã động cơ");
