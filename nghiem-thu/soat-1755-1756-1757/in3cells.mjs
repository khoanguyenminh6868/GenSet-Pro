// Mọi chuỗi ô có inch khối (cn/ specTables + sources/*.md): cổng SPEC.disp + normalize, cũ ↔ mới.
import fs from "node:fs";
import path from "node:path";
const [,, oldDir, newDir, outFile] = process.argv;
function load(dir) {
  const win = {};
  for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) new Function("window", "module", fs.readFileSync(path.join(dir, "web", f), "utf8"))(win, undefined);
  return { C: win.GenbidCatalog, SN: win.GenbidSpecNorm };
}
const A = load(oldDir), B = load(newDir);
const U = /\d\s*(in\.?\s*3|in3|in³|cu\.?\s*in|cubic\s*inch)/i;
const cells = new Map(); // value -> where
const add = (v, w) => { v = v.trim(); if (v && U.test(v.normalize("NFKC"))) { if (!cells.has(v)) cells.set(v, []); cells.get(v).push(w); } };
const cn = path.join(newDir, "suppliers", "cn");
for (const f of fs.readdirSync(cn)) { const s = JSON.parse(fs.readFileSync(path.join(cn, f), "utf8")); (s.specTables || []).forEach((t) => (t.rows || []).forEach((r) => String(r).split("|").forEach((c) => add(c, `cn/${f}:n${t.n}`)))); }
const src = path.join(newDir, "suppliers", "sources");
for (const d of fs.readdirSync(src)) { const dd = path.join(src, d); if (!fs.statSync(dd).isDirectory()) continue; for (const f of fs.readdirSync(dd)) { if (!f.endsWith(".md")) continue; const t = fs.readFileSync(path.join(dd, f), "utf8"); for (const line of t.split("\n")) { if (!U.test(line.normalize("NFKC"))) continue; line.split("|").forEach((c) => add(c, `sources/${d}/${f}`)); const m = line.match(/:\s*(.*)$/); if (m) add(m[1], `sources/${d}/${f}`); } } }
const run = (X, v, label) => { let ok = null, n = null; try { ok = X.C.SPEC.disp.ok.test(v); } catch (e) { ok = "ERR"; } try { const r = X.SN.normalize({ key: "disp", label, value: v }, {}); n = r && { unit: r.unit, num: r.num, options: r.options, missing: r.missing }; } catch (e) { n = "ERR " + e.message; } return { ok, n: JSON.stringify(n) }; };
const rows = []; let chg = 0;
for (const [v, w] of [...cells].sort((a, b) => a[0].localeCompare(b[0]))) {
  const a = run(A, v, "Displacement"), b = run(B, v, "Displacement");
  const same = a.ok === b.ok && a.n === b.n; if (!same) chg++;
  rows.push(`${same ? "=" : "ĐỔI"}\t[${v}]\tcổng ${a.ok}→${b.ok}\tcũ ${a.n}\tmới ${b.n}\t${w.length}x ${w[0]}`);
}
fs.writeFileSync(outFile, `ô khác nhau=${cells.size} đổi=${chg}\n` + rows.join("\n"));
console.log(`ô khác nhau=${cells.size} đổi=${chg}`);
