// Thông số chỉ MỘT nguồn (bản ghi mới) ghi cho mã đó: không NCC / nguồn nào khác có cùng (mã, khoá). Dùng bản ghi của nhánh PR.
import { loadSide, records } from "/tmp/claude-0/s/571872746876/scratchpad/wt-pr/suppliers/spec-diff.mjs";
import fs from "node:fs";
const B = loadSide("/tmp/claude-0/s/571872746876/scratchpad/wt-pr"), C = B.C;
const N = JSON.parse(fs.readFileSync("/tmp/claude-0/s/571872746876/scratchpad/chk/new.json", "utf8"));
const rb = records(B);
const K = (s) => C.keyOf(String(s));
// chỉ mục: (loại, mã) → danh sách {sup,n,key→value}
const idx = new Map();
for (const [k, o] of rb) {
  const id = `${o.kind}|${K(o.model)}`;
  if (!idx.has(id)) idx.set(id, []);
  idx.get(id).push({ sup: o.supplierId, n: o.n, specs: Object.fromEntries((o.specs || []).map((s) => [s.key, s.value])) });
}
const RULE = new Set(["disp", "cyl", "compr", "fuel", "fuel75", "fuel50", "bore", "pf", "speed", "ip", "altPhase", "asp", "gov", "oil", "coolant", "weight", "dims", "controller", "excit", "vreg", "freg"]);
const rows = [];
for (const o of N.added) {
  const id = `${o.kind}|${K(o.model)}`;
  const same = idx.get(id) || [];
  const others = same.filter((x) => !(x.sup === o.sup && x.n === o.n));
  const newCode = others.length === 0;
  for (const s of o.specs) {
    const has = others.filter((x) => x.specs[s.key] != null);
    if (!has.length) rows.push([o.sup, o.genset, o.kind, o.model, s.key, s.value, newCode ? "mã mới (không NCC khác)" : `mã có ${others.length} bản ghi khác nhưng không có ${s.key}`]);
  }
}
fs.writeFileSync("/tmp/claude-0/s/571872746876/scratchpad/chk/sole.tsv", ["ncc\ttổ máy\tloại\tmã\tkhoá\tgiá trị\tnguồn duy nhất vì"].concat(rows.map((r) => r.join("\t"))).join("\n"));
const by = {}; for (const r of rows) { by[r[4]] = (by[r[4]] || 0) + 1; }
console.log("thông số duy nhất:", rows.length, JSON.stringify(by));
for (const r of rows.filter((r) => r[0] !== "penlucky" && /^(disp|cyl|compr|fuel|fuel75|fuel50|bore|ip|altPhase)$/.test(r[4]))) console.log(" ", r.join(" | "));
