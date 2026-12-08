// So cấu hình ghép prep cờ bật main ↔ nhánh từ log do-ghep (mỗi dòng JSON). node cmp-ghep.mjs <main.log…> -- <nhánh.log…>
import fs from "node:fs";
const args = process.argv.slice(2), k = args.indexOf("--");
const rd = (fs_) => fs_.flatMap((f) => fs.readFileSync(f, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l)));
const A = rd(args.slice(0, k)), B = rd(args.slice(k + 1));
const id = (r) => `${r.key}${r.size ? ` ${r.size}` : ""}`, sig = (c) => `${c.engine} | ${c.alternator} | ${c.controller}`;
let same = 0; const diff = [];
for (const a of A) {
  const b = B.find((x) => id(x) === id(a));
  if (!b) { diff.push(`${id(a)}: thiếu ở nhánh`); continue; }
  const sa = (a.configs || []).map(sig), sb = (b.configs || []).map(sig);
  if (JSON.stringify(sa) === JSON.stringify(sb)) { same++; continue; }
  diff.push(`${id(a)} (${sa.length} → ${sb.length}):\n  mất: ${sa.filter((x) => !sb.includes(x)).join("\n        ") || "-"}\n  thêm: ${sb.filter((x) => !sa.includes(x)).join("\n        ") || "-"}${sa.filter((x) => sb.includes(x)).length === sa.length && sa.length === sb.length ? "\n  (chỉ đổi thứ tự)" : ""}`);
}
console.log(`lượt ${A.length}: giống ${same}, khác ${diff.length}; ghép ${A.reduce((n, r) => n + (r.n || 0), 0)} → ${B.reduce((n, r) => n + (r.n || 0), 0)}`);
console.log(diff.join("\n"));
