// Soát #1641: liệt kê mọi bản ghi có fuel đổi giữa gốc và nhánh (fromSupplier + gensetsOf), kèm kiểm chữ nguồn.
import fs from "node:fs";
import path from "node:path";
const [A, B, OUT] = process.argv.slice(2);
const SD = "file://" + path.resolve(A, "suppliers", "spec-diff.mjs");
const m = await import(SD);
const a = m.loadSide(A), b = m.loadSide(B);
const ra = new Map([...m.records(a), ...m.gensetRecords(a)]), rb = new Map([...m.records(b), ...m.gensetRecords(b)]);
const rows = [["ncc", "n", "loai", "model", "genset", "dong", "fuel_cu", "fuel_moi", "from", "why"]];
let other = 0;
for (const [k, o] of rb) {
  const p = ra.get(k); if (!p) { other++; continue; }
  if (o.fuel === p.fuel && o.fuelFrom === p.fuelFrom && o.fuelWhy === p.fuelWhy) continue;
  rows.push([o.supplierId, o.n, o.kind, o.model, o.genset || "", (o.line || "").replace(/\s+/g, " ").slice(0, 120), p.fuel || "", o.fuel || "", o.fuelFrom || "", o.fuelWhy || ""]);
}
fs.writeFileSync(OUT, rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log("đổi", rows.length - 1, "chỉ mới", other, "bản ghi gốc", ra.size, "mới", rb.size);
// kiểm: bản ghi chỉ cũ
let onlyA = 0; for (const k of ra.keys()) if (!rb.has(k)) onlyA++; console.log("chỉ cũ", onlyA);
