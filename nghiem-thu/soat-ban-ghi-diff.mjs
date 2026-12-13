// Dùng: node ban-ghi-diff.mjs <cây A> <cây B> <out.tsv>
// So MỌI bản ghi fromSupplier của MỌI NCC giữa hai cây (JSON chuẩn hoá khoá), liệt kê từng trường đổi / thêm / mất.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [A, B, OUT] = process.argv.slice(2).map((x) => path.resolve(x));
const dump = async (dir) => {
  const { loadSide } = await import(pathToFileURL(path.join(dir, "suppliers/spec-diff.mjs")).href);
  const side = loadSide(dir), m = new Map(); let total = 0;
  for (const s of side.S) {
    const recs = side.C.fromSupplier(s);
    const cnt = new Map();
    for (const r of recs) {
      const base = `${s.id}|${r.n}|${r.table}|${r.row}|${r.kind}|${r.model}|${r.genset || ""}|${r.line ? r.line.slice(0, 60) : ""}`;
      const k = base + "#" + (cnt.set(base, (cnt.get(base) || 0) + 1).get(base));
      m.set(k, r); total++;
    }
  }
  return { m, total, nSup: side.S.length };
};
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((q) => [q, x[q]])) : x));
const a = await dump(A), b = await dump(B);
const rows = [["loại", "khoá", "trường", "trước", "sau"]];
let same = 0, chg = 0, add = 0, del = 0;
for (const [k, ra] of a.m) {
  const rb = b.m.get(k);
  if (!rb) { del++; rows.push(["MẤT", k, "", "", ""]); continue; }
  if (canon(ra) === canon(rb)) { same++; continue; }
  chg++;
  for (const f of new Set([...Object.keys(ra), ...Object.keys(rb)])) if (canon(ra[f]) !== canon(rb[f])) rows.push(["ĐỔI", k, f, canon(ra[f])?.slice(0, 300) ?? "", canon(rb[f])?.slice(0, 300) ?? ""]);
}
for (const k of b.m.keys()) if (!a.m.has(k)) { add++; rows.push(["THÊM", k, "", "", ""]); }
fs.writeFileSync(OUT, rows.map((r) => r.join("\t")).join("\n"));
console.log(JSON.stringify({ a: a.total, b: b.total, nSupA: a.nSup, nSupB: b.nSup, same, chg, add, del }));
