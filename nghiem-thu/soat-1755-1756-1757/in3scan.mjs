// Soát độc lập #1755: so MỌI bản ghi (normalizeRecord) main ↔ PR + quét mọi ô có in.3/in3/cu in/in³ trong cn/ và sources/.
import fs from "node:fs";
import path from "node:path";
const [,, oldDir, newDir, outFile] = process.argv;
function load(dir) {
  const win = {};
  for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) new Function("window", "module", fs.readFileSync(path.join(dir, "web", f), "utf8"))(win, undefined);
  const cn = path.join(dir, "suppliers", "cn");
  const S = fs.readdirSync(cn).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(cn, f), "utf8")));
  return { C: win.GenbidCatalog, SN: win.GenbidSpecNorm, S };
}
const A = load(oldDir), B = load(newDir);
const IN3 = /in\.?\s*3|in3|cu\.?\s*in|in³|cubic\s*inch/i;
// 1) mọi ô có in3 trong specTables (cn/)
const cells = [];
for (const s of B.S) (s.specTables || []).forEach((t, ti) => (t.rows || []).forEach((r, ri) => {
  const cs = String(r).split("|").map((x) => x.trim());
  cs.forEach((c) => { if (c && IN3.test(c.normalize("NFKC")) ) cells.push({ id: s.id || s.supplierId, n: t.n, ti, ri, row: r, cell: c }); });
}));
// 2) bản ghi mỗi bên
function recs(X) {
  const m = new Map();
  for (const s of X.S) {
    if (s.status === "incomplete") continue;
    const seen = new Map();
    for (const o of X.C.fromSupplier(s)) {
      let k = [o.supplierId, o.n, o.table, o.row ?? "L", o.kind].join("|");
      const c = seen.get(k) || 0; seen.set(k, c + 1); if (c) k += "#" + c;
      let norm = [];
      try { norm = X.SN.normalizeRecord(o, s.specTables?.[o.table]?.rows).map(({ raw, ...r }) => r); } catch (e) { norm = [{ err: String(e) }]; }
      m.set(k, { o, norm, specs: JSON.stringify((o.specs || []).map((x) => [x.key, x.value, x.label])), model: o.model });
    }
  }
  return m;
}
const ra = recs(A), rb = recs(B);
const out = [];
let nDiff = 0, onlyA = 0, onlyB = 0, same = 0;
for (const [k, a] of ra) {
  const b = rb.get(k);
  if (!b) { onlyA++; out.push(`MẤT\t${k}`); continue; }
  const ja = JSON.stringify(a.norm), jb = JSON.stringify(b.norm);
  if (a.specs !== b.specs || ja !== jb || a.model !== b.model) { nDiff++; out.push(`ĐỔI\t${k}\tspecsĐổi=${a.specs !== b.specs}\n  cũ specs: ${a.specs !== b.specs ? a.specs : "="}\n  mới specs: ${a.specs !== b.specs ? b.specs : "="}\n  cũ norm: ${ja}\n  mới norm: ${jb}`); } else same++;
}
for (const k of rb.keys()) if (!ra.has(k)) { onlyB++; out.push(`THÊM\t${k}\t${rb.get(k).model}`); }
out.unshift(`bản ghi cũ=${ra.size} mới=${rb.size} giống=${same} đổi=${nDiff} mất=${onlyA} thêm=${onlyB}`);
// 3) mỗi ô in3: có vào disp spec ở bên nào, kết quả
out.push(`\n== Ô có in3 trong specTables (cn/): ${cells.length}`);
for (const c of cells) {
  const find = (X, R) => { const sup = X.S.find((s) => (s.id || s.supplierId) === c.id); const res = []; for (const [k, v] of R) if (k.startsWith(`${c.id}|${c.n}|${c.ti}|`)) for (const sp of v.o.specs || []) if (String(sp.value).includes(c.cell)) res.push(`${v.model}:${sp.key}`); return res; };
  const fa = find(A, ra), fb = find(B, rb);
  const normOf = (R, X) => { const r = []; for (const [k, v] of R) if (k.startsWith(`${c.id}|${c.n}|${c.ti}|`)) for (const sp of v.o.specs || []) if (String(sp.value).includes(c.cell)) { const nn = v.norm.find((x) => x.key === sp.key && String(x.raw ?? "").length >= 0); r.push(JSON.stringify(v.norm.filter((x) => x.key === sp.key).map((x) => ({ unit: x.unit, num: x.num, options: x.options, missing: x.missing })))); } return r; };
  out.push(`${c.id}\tn${c.n}\tbảng${c.ti}\tdòng${c.ri}\t[${c.cell}]\tcũ:${fa.join(",") || "không vào bản ghi"} ${normOf(ra).join("")}\tmới:${fb.join(",") || "không vào bản ghi"} ${normOf(rb).join("")}`);
}
fs.writeFileSync(outFile, out.join("\n"));
console.log(out[0], "cells", cells.length);
