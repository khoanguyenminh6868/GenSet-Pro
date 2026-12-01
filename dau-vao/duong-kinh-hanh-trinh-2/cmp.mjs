// So MỌI bản ghi fromSupplier hai bên theo từng spec (khoá + nhãn + giá trị): thêm / mất / đổi.
// node cmp.mjs <oldDir> <newDir> <out.tsv>
import fs from "node:fs";
import { loadSide, records } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const [oldDir, newDir, out] = process.argv.slice(2);
const A = loadSide(oldDir), B = loadSide(newDir);
const ma = records(A), mb = records(B);
const rows = [], cnt = {};
const add = (k, o, what, key, oldv, newv, label) => {
  cnt[`${what} ${key}`] = (cnt[`${what} ${key}`] || 0) + 1;
  rows.push([what, key, o.supplierId, o.n, o.table, o.row ?? "", o.kind, o.model, o.genset || "", label || "", oldv ?? "", newv ?? "", o.line || (o.lines?.rows || []).join(" ⏎ ").slice(0, 300)].join("\t"));
};
const other = (o) => JSON.stringify({ ...o, specs: undefined });
let recChanged = 0;
for (const [k, b] of mb) {
  const a = ma.get(k);
  if (!a) { add(k, b, "bản ghi mới", "-", "", "", ""); continue; }
  if (JSON.stringify(a) === JSON.stringify(b)) continue;
  recChanged++;
  if (other(a) !== other(b)) add(k, b, "đổi ngoài specs", "-", other(a).slice(0, 200), other(b).slice(0, 200), "");
  const byKey = (o) => { const m = new Map(); for (const s of o.specs || []) { const l = m.get(s.key) || []; l.push(s); m.set(s.key, l); } return m; };
  const ka = byKey(a), kb = byKey(b);
  for (const key of new Set([...ka.keys(), ...kb.keys()])) {
    const x = ka.get(key) || [], y = kb.get(key) || [];
    const sx = x.map((s) => s.value).join(" ‖ "), sy = y.map((s) => s.value).join(" ‖ ");
    const lx = x.map((s) => s.label).join(" ‖ "), ly = y.map((s) => s.label).join(" ‖ ");
    if (sx === sy && lx === ly) { if (JSON.stringify(x) !== JSON.stringify(y)) add(k, b, "đổi thuộc tính", key, JSON.stringify(x), JSON.stringify(y), ly); continue; }
    if (!x.length) add(k, b, "thêm", key, "", sy, ly);
    else if (!y.length) add(k, b, "mất", key, sx, "", lx);
    else add(k, b, "đổi", key, sx, sy, `${lx} → ${ly}`);
  }
}
for (const [k, a] of ma) if (!mb.has(k)) add(k, a, "bản ghi mất", "-", "", "", "");
fs.writeFileSync(out, ["loại\tkhoá\tNCC\tn\tbảng\tdòng\tvai\tmodel\ttổ máy\tnhãn\tcũ\tmới\tdòng nguồn", ...rows].join("\n") + "\n");
console.log({ recA: ma.size, recB: mb.size, recChanged, cnt });
