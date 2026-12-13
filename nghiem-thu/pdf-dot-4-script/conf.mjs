// node conf.mjs <wt> <id,id,...> — bản ghi tờ (n 1001+) của các NCC nêu: (1) hình học xi lanh tự mâu thuẫn trên CHÍNH bản ghi
// (cyl × π/4 × bore² × stroke lệch dung tích > 5 %); (2) cyl / disp / compr / bore khác MỌI số NCC khác ghi cho cùng khoá động cơ
// (mâu thuẫn nguồn); (3) số chỉ một nguồn (khoá không NCC khác ghi). In TSV: loai, ncc, n, tổ máy, động cơ, khoá, giá trị, số khác.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, idList] = process.argv;
const IDS = idList.split(",");
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const num = (v) => { const m = String(v).replace(",", ".").match(/\d+(\.\d+)?/); return m ? +m[0] : null; };
const compr = (v) => { const m = String(v).match(/(\d+(?:[.,]\d+)?)\s*[:：]\s*1/); return m ? +m[1].replace(",", ".") : null; };
const bore = (v) => { const m = String(v).replace(/,/g, ".").match(/(\d+(?:\.\d+)?)\s*[x×X*]\s*(\d+(?:\.\d+)?)/); return m ? [+m[1], +m[2]] : null; };
const dispL = (sp) => { const x = num(sp.value); if (x == null) return null; const u = `${sp.value} ${sp.unitCell || ""} ${sp.label || ""}`; if (/cc|cm3|cm³|ml/i.test(u)) return x / 1000; return x > 100 ? null : x; };
const NEW = (o) => IDS.includes(o.supplierId) && C.isSheetNo(+o.n);
const all = [];
for (const f of fs.readdirSync(path.join(wt, "suppliers", "cn")).filter((x) => x.endsWith(".json"))) {
  const s = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", f), "utf8"));
  for (const o of C.fromSupplier(s)) if (o.kind === "engine") all.push(o);
}
const by = new Map();
for (const o of all) { const k = C.keyOf(o.model); if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
const val = (o, key) => { const sp = (o.specs || []).find((s) => s.key === key); if (!sp) return null; return key === "compr" ? compr(sp.value) : key === "disp" ? dispL(sp) : key === "bore" ? (bore(sp.value) || []).join("x") || null : num(sp.value); };
const out = [];
for (const o of all.filter(NEW)) {
  const cyl = val(o, "cyl"), b = bore((o.specs || []).find((s) => s.key === "bore")?.value || ""), d = val(o, "disp");
  if (cyl && b && d) { const g = cyl * Math.PI / 4 * b[0] ** 2 * b[1] / 1e6; if (Math.abs(g - d) / d > 0.05) out.push(["hinh-hoc", o.supplierId, o.n, o.genset, o.model, "cyl/bore/disp", `${cyl} × ${b.join("x")} → ${g.toFixed(2)} L ≠ ${d} L`, ""]); }
  const others = by.get(C.keyOf(o.model)).filter((x) => x.supplierId !== o.supplierId);
  for (const key of ["cyl", "disp", "compr", "bore"]) {
    const v = val(o, key);
    if (v == null) continue;
    const ov = others.map((x) => [x.supplierId, val(x, key)]).filter(([, y]) => y != null);
    if (!ov.length) { out.push(["mot-nguon", o.supplierId, o.n, o.genset, o.model, key, v, ""]); continue; }
    const same = (y) => (key === "bore" ? y === v : key === "disp" ? Math.abs(y - v) / v <= 0.01 : y === v);
    if (!ov.some(([, y]) => same(y))) out.push(["mau-thuan", o.supplierId, o.n, o.genset, o.model, key, v, [...new Set(ov.map(([s, y]) => `${y}@${s}`))].join(" ")]);
  }
}
console.log(out.map((r) => r.join("\t")).join("\n"));
const c = {}; for (const r of out) c[r[0]] = (c[r[0]] || 0) + 1;
console.error(JSON.stringify(c));
