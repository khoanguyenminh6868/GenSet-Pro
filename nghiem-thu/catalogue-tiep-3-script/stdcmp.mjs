// So hai thư mục --out của spec-standard.mjs (mọi doc, theo nội dung): doc thêm / mất / đổi, và với doc đổi: trường nào đổi.
// node stdcmp.mjs <gốc> <nhánh> <out.tsv>
import fs from "node:fs";
import path from "node:path";
const [A, B, out] = process.argv.slice(2);
const walk = (d, p = "") => fs.readdirSync(path.join(d, p), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d, path.join(p, e.name)) : [path.join(p, e.name)]));
const fa = new Set(walk(A)), fb = new Set(walk(B));
const rows = [], cnt = { them: 0, mat: 0, doi: 0, giong: 0 };
const flat = (o, p = "", m = {}) => { if (o && typeof o === "object" && !Array.isArray(o)) { for (const k of Object.keys(o)) flat(o[k], p ? `${p}.${k}` : k, m); } else m[p] = JSON.stringify(o); return m; };
for (const f of [...new Set([...fa, ...fb])].sort()) {
  if (!fa.has(f)) { cnt.them++; rows.push(["THÊM", f]); continue; }
  if (!fb.has(f)) { cnt.mat++; rows.push(["MẤT", f]); continue; }
  const x = fs.readFileSync(path.join(A, f), "utf8"), y = fs.readFileSync(path.join(B, f), "utf8");
  if (x === y) { cnt.giong++; continue; }
  cnt.doi++;
  const p = flat(JSON.parse(x)), q = flat(JSON.parse(y));
  const ks = [...new Set([...Object.keys(p), ...Object.keys(q)])].filter((k) => p[k] !== q[k]);
  const top = [...new Set(ks.map((k) => k.split(".").slice(0, 2).join(".")))];
  rows.push(["ĐỔI", f, top.join(", ").slice(0, 400)]);
}
fs.writeFileSync(out, rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log(cnt);
