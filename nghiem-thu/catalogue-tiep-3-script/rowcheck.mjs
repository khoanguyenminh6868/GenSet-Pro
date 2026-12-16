// Soát độc lập: mọi dòng bảng MỚI (nhánh có, gốc không) của saonon / senci n5001+ phải ra từ chữ PDF: các ô ghi, xếp lại theo thứ tự
// cột nguồn, là dãy con (đúng thứ tự) của dãy ô 1–4 dòng chữ -table liền nhau bắt đầu ở dòng có model (ô "S2500EC 2500" tách theo dấu cách).
// node rowcheck.mjs <cn gốc> <cn nhánh> <thư mục chữ> <id>
import fs from "node:fs";
const [aF, bF, D, id] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(aF, "utf8")), B = JSON.parse(fs.readFileSync(bF, "utf8"));
const KEEP = { 2019: [0, 2, 3, 4, 5, 12, 15, 6, 7, 9, 8, 10, 11, 13], 2023: [0, 1, 2, 3, 4, 10, 15, 5, 6, 7, 8, 9, 11, 12, 13], senci: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
const file = (u) => u.split("/").pop().replace(/\.pdf$/, "");
const cells = (l) => l.trim().replace(/^\|/, "").split("|").map((c) => c.trim()).flatMap((c) => (/^S\d+[A-Z]+ \d+$/.test(c) ? c.split(" ") : [c]));
const oldRows = new Set(A.specTables.flatMap((t) => t.rows.map((r) => `${t.n}|${r}`)));
let ok = 0; const bad = [];
for (const t of B.specTables.filter((t) => t.n >= 5001)) {
  const src = B.sources.find((s) => s.n === t.n), f = file(src.url);
  const keep = id === "senci" ? KEEP.senci : f === "20231220145229031" ? KEEP[2023] : KEEP[2019];
  const order = keep.map((k, i) => [k, i]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const lines = fs.readFileSync(`${D}/${f}.txt`, "utf8").split("\n").map((l) => l.trim());
  for (const r of t.rows) {
    if (oldRows.has(`${t.n}|${r}`)) continue;
    const w = cells(r), seq = order.map((i) => w[i]);
    let hit = false;
    for (let a = 0; a < lines.length && !hit; a++) {
      if (!lines[a].startsWith("|") || !cells(lines[a]).includes(seq[0])) continue;
      const pool = lines.slice(a, a + 4).filter((l) => l.startsWith("|")).flatMap(cells);
      let p = pool.indexOf(seq[0]);
      hit = seq.slice(1).every((c) => { const q = pool.indexOf(c, p + 1); if (q < 0) return false; p = q; return true; });
    }
    if (hit) ok++; else bad.push(`${t.n}\t${r}`);
  }
}
console.log(`${id}: ${ok} dòng mới khớp chữ PDF, ${bad.length} không khớp`); for (const x of bad) console.log("  KHÔNG KHỚP", x);
