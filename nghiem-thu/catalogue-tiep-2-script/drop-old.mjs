// Xoá bảng cũ n2001–2078 mà old-vs-new.tsv ghi "chứa trọn" (bảng + nguồn + tệp sources/<n>.md), trỏ productLines của chúng
// sang n mới. node drop-old.mjs <repo> <old-vs-new.tsv> <n mới>
import fs from "node:fs";
import path from "node:path";
const [root, tsv, nNewArg] = process.argv.slice(2);
const nNew = +nNewArg;
const gone = new Set(fs.readFileSync(tsv, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t")).filter((c) => c[2] === "chứa trọn").map((c) => +c[0]));
const f = path.join(root, "suppliers", "cn", "saonon.json");
const S = JSON.parse(fs.readFileSync(f, "utf8"));
const before = { t: S.specTables.length, s: S.sources.length };
S.specTables = S.specTables.filter((t) => !gone.has(t.n));
const srcGone = S.sources.filter((s) => gone.has(s.n));
S.sources = S.sources.filter((s) => !gone.has(s.n));
for (const s of srcGone) fs.rmSync(path.join(root, "suppliers", s.file), { force: false });
const re = (arr) => [...new Set(arr.map((n) => (gone.has(n) ? nNew : n)))];
let pl = 0;
for (const p of S.productLines) {
  const a = JSON.stringify(p);
  if (p.src) p.src = re(p.src);
  if (p.power && p.power.src) p.power.src = re(p.power.src);
  if (JSON.stringify(p) !== a) pl++;
}
// câu trích của nguồn mới = mọi dòng bảng của nó (như tide #1789 / genmac #1785 / deman): productLines trỏ sang cần số của dòng
const srcNew = S.sources.find((s) => s.n === nNew);
srcNew.quote = S.specTables.filter((t) => t.n === nNew).flatMap((t) => t.rows);
fs.writeFileSync(f, JSON.stringify(S, null, 2) + "\n", "utf8");
console.log(`bảng ${before.t} → ${S.specTables.length}, nguồn ${before.s} → ${S.sources.length} (xoá ${srcGone.length} tệp), productLines trỏ lại ${pl}`);
