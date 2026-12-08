// node stddiff.mjs <dirA> <dirB> <out.tsv> : mọi mục đổi giữa hai bản chuẩn (--out), theo doc / trường / giá trị.
import fs from "node:fs"; import path from "node:path";
const [a, b, out] = process.argv.slice(2);
const files = new Set([...fs.readdirSync(a), ...fs.readdirSync(b)]);
const rd = (d, f) => (fs.existsSync(path.join(d, f)) ? JSON.parse(fs.readFileSync(path.join(d, f), "utf8")) : null);
const vkey = (it) => JSON.stringify(it.value);
const rows = [["doc", "truong", "loai", "gia_tri", "raw", "ids_truoc", "ids_sau", "maker_truoc", "maker_sau", "src_sau", "khac"].join("\t")];
const cl = (s) => String(s ?? "").replace(/[\t\n\r]+/g, " ");
let docs = 0;
for (const f of [...files].sort()) {
  const x = rd(a, f), y = rd(b, f);
  if (JSON.stringify(x) === JSON.stringify(y)) continue;
  docs++;
  if (!x || !y) { rows.push([f, "", x ? "MAT_DOC" : "THEM_DOC"].join("\t")); continue; }
  const keys = new Set([...Object.keys(x.fields || {}), ...Object.keys(y.fields || {})]);
  for (const k of [...keys].sort()) {
    const xa = x.fields[k] || [], ya = y.fields[k] || [];
    const mx = new Map(xa.map((i) => [vkey(i), i])), my = new Map(ya.map((i) => [vkey(i), i]));
    for (const [v, i] of my) {
      const o = mx.get(v);
      if (o && JSON.stringify(o) === JSON.stringify(i)) continue;
      const diffKeys = o ? [...new Set([...Object.keys(o), ...Object.keys(i)])].filter((q) => JSON.stringify(o[q]) !== JSON.stringify(i[q])).join(",") : "";
      rows.push([y.id, k, o ? "DOI" : "THEM", v, i.raw, o ? (o.ids || []).join(",") : "", (i.ids || []).join(","), o ? !!o.maker : "", !!i.maker, JSON.stringify(i.src || ""), diffKeys].map(cl).join("\t"));
    }
    for (const [v, i] of mx) if (!my.has(v)) rows.push([y.id, k, "MAT", v, i.raw, (i.ids || []).join(","), "", !!i.maker, "", JSON.stringify(i.src || ""), ""].map(cl).join("\t"));
  }
  for (const q of Object.keys({ ...x, ...y })) if (q !== "fields" && q !== "hash" && JSON.stringify(x[q]) !== JSON.stringify(y[q])) rows.push([y.id, "(doc)" + q, "DOI", JSON.stringify(y[q]).slice(0, 200), "", "", "", "", "", "", JSON.stringify(x[q]).slice(0, 200)].map(cl).join("\t"));
}
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(`doc đổi ${docs}, mục ${rows.length - 1}`);
const c = {}; for (const r of rows.slice(1)) { const t = r.split("\t")[2]; c[t] = (c[t] || 0) + 1; } console.log(c);
