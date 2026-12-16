// Ghép bản ghi mất ↔ thêm theo NCC + n + vai + dòng nguồn; in trường đổi. node pair.mjs <gone> <added> <out.tsv>
import fs from "node:fs";
const [gF, aF, out] = process.argv.slice(2);
const r = (f) => fs.readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
const g = r(gF), a = r(aF);
const key = (o) => [o.sup, o.n, o.kind, o.line].join("|");
const S = (v) => JSON.stringify(v);
const rows = [];
const used = new Set();
for (const o of g) {
  const i = a.findIndex((x, j) => !used.has(j) && key(x) === key(o));
  if (i < 0) { rows.push(["MẤT", o.sup, o.n, o.kind, o.genset || "", o.model || "", o.other || "", "", String(o.line ?? "").slice(0, 160)]); continue; }
  used.add(i);
  const b = a[i], ks = [...new Set([...Object.keys(o), ...Object.keys(b)])].filter((k) => S(o[k]) !== S(b[k]));
  rows.push(["ĐỔI", o.sup, o.n, o.kind, o.genset || "", o.model || "", o.other || "", ks.map((k) => `${k}: ${S(o[k])?.slice(0, 80)} → ${S(b[k])?.slice(0, 80)}`).join(" ; "), String(o.line ?? "").slice(0, 160)]);
}
a.forEach((b, j) => { if (!used.has(j)) rows.push(["THÊM", b.sup, b.n, b.kind, b.genset || "", b.model || "", b.other || "", "", String(b.line ?? "").slice(0, 160)]); });
fs.writeFileSync(out, rows.map((x) => x.join("\t")).join("\n") + "\n");
const c = {}; for (const x of rows) c[x[0]] = (c[x[0]] || 0) + 1; console.log(c);
