// so hai thư mục bản chuẩn (--out) theo doc id: doc thêm / mất / đổi; với doc đổi: trường nào đổi, giá trị nào thêm / mất (bỏ khoá hash)
import fs from "node:fs";
import path from "node:path";
const [A, B] = process.argv.slice(2);
const ls = (d) => new Map(fs.readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => { const x = JSON.parse(fs.readFileSync(path.join(d, f), "utf8")); return [x.id || f, x]; }));
const a = ls(A), b = ls(B);
const strip = (x) => { const { hash, ...r } = x; return r; };
const val = (it) => JSON.stringify({ v: it.value ?? it.kwm ?? it, u: it.unit ?? null, c: it.cond ?? null });
const out = [];
for (const [id, x] of a) if (!b.has(id)) out.push(`MẤT doc\t${id}`);
for (const [id, y] of b) if (!a.has(id)) out.push(`THÊM doc\t${id}\t${Object.keys(y.fields || y.models || {}).join(",")}`);
for (const [id, x] of a) {
  const y = b.get(id);
  if (!y || JSON.stringify(strip(x)) === JSON.stringify(strip(y))) continue;
  const fx = x.fields || {}, fy = y.fields || {};
  const keys = new Set([...Object.keys(fx), ...Object.keys(fy)]);
  const parts = [];
  for (const k of keys) {
    if (JSON.stringify(fx[k]) === JSON.stringify(fy[k])) continue;
    const va = new Map((fx[k] || []).map((i) => [val(i), i])), vb = new Map((fy[k] || []).map((i) => [val(i), i]));
    const add = [...vb.keys()].filter((v) => !va.has(v)), del = [...va.keys()].filter((v) => !vb.has(v));
    const ids = [...va.keys()].filter((v) => vb.has(v) && JSON.stringify(va.get(v).ids) !== JSON.stringify(vb.get(v).ids)).map((v) => `${v} ids ${(va.get(v).ids || []).length}→${(vb.get(v).ids || []).length}${(vb.get(v).ids || []).includes("genmac") && !(va.get(v).ids || []).includes("genmac") ? "+genmac" : ""}${(va.get(v).ids || []).includes("genmac") && !(vb.get(v).ids || []).includes("genmac") ? "-genmac" : ""}`);
    const other = !add.length && !del.length && !ids.length ? ["(src/raw/thứ tự)"] : [];
    parts.push(`${k}: ${[...add.map((v) => `+${v}`), ...del.map((v) => `-${v}`), ...ids, ...other].join(" ")}`);
  }
  for (const k of Object.keys(strip(x))) if (k !== "fields" && JSON.stringify(x[k]) !== JSON.stringify(y[k])) parts.push(`${k} đổi`);
  out.push(`ĐỔI doc\t${id}\t${parts.join(" | ")}`);
}
console.log(out.join("\n"));
console.error(`${a.size} → ${b.size} doc, ${out.length} khác`);
