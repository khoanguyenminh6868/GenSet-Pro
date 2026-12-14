// So doc động cơ main ↔ nhánh: bỏ `makers`, `makerKeys`, `hash` thì phải y nhau; đo byte thêm.
import fs from "node:fs";
const a = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).docs, b = JSON.parse(fs.readFileSync(process.argv[3], "utf8")).docs;
const strip = (d) => { const { makers, makerKeys, hash, ...r } = d; return JSON.stringify(r); };
const A = new Map(a.map((d) => [d.id, d]));
let same = 0, diff = 0, withNew = 0, extra = 0, hashCh = 0, bytesA = 0, bytesB = 0;
for (const d of b) {
  const o = A.get(d.id);
  bytesB += JSON.stringify(d).length; if (o) bytesA += JSON.stringify(o).length;
  if (!o || strip(o) !== strip(d)) { diff++; continue; }
  same++;
  if (d.makers) { withNew++; extra += JSON.stringify({ makers: d.makers, makerKeys: d.makerKeys }).length; }
  if (o.hash !== d.hash) hashCh++;
}
console.log({ main: a.length, nhanh: b.length, giongSauKhiBo: same, khac: diff, docCoKhoaMoi: withNew, docDoiBam: hashCh, byteThem: extra, byteMain: bytesA, byteNhanh: bytesB });
