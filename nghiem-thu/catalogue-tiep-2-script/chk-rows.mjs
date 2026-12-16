// Soát dòng mới của một bảng cn với chữ PDF: mỗi dòng mới (không có ở bản gốc) phải dựng lại được từ MỘT dòng chữ PDF
// "| M | MS | …16 ô" (đứng riêng, hoặc nửa trái / phải của dòng 32 ô) theo thứ tự `keep`.
// node chk-rows.mjs <cn mới> <cn gốc> <n> <tệp chữ PDF>
import fs from "node:fs";
const [newF, oldF, nArg, txtF] = process.argv.slice(2);
const n = +nArg;
const rowsOf = (f) => JSON.parse(fs.readFileSync(f, "utf8")).specTables.filter((t) => t.n === n).flatMap((t) => t.rows);
const oldRows = new Set(rowsOf(oldF));
const added = rowsOf(newF).filter((r) => !oldRows.has(r));
const KEEP = [0, 2, 3, 4, 5, 12, 15, 6, 7, 9, 8, 10, 11, 13];
const cand = [];
for (const line of fs.readFileSync(txtF, "utf8").split("\n")) {
  const c = line.trim().startsWith("|") ? line.trim().split("|").slice(1).map((x) => x.trim()) : [];
  if (c.length && c[c.length - 1] === "") c.pop();
  for (const off of c.length === 32 ? [0, 16] : c.length === 16 ? [0] : []) cand.push(c.slice(off, off + 16));
}
let ok = 0, bad = 0;
const counts = new Map();
for (const r of added) counts.set(r, (counts.get(r) || 0) + 1);
for (const [r, k] of counts) {
  const hits = cand.filter((c) => c[1] === c[0] + "S" && "| " + KEEP.map((i) => c[i]).join(" | ") === r);
  if (hits.length >= k) ok += k; else { bad += k; console.log("LỆCH", k, hits.length, r); }
}
console.log(`n${n}: thêm ${added.length} dòng, khớp chữ PDF ${ok}, lệch ${bad}`);
for (const r of added) console.log("  +", r);
