// node cellcheck.mjs <wt> <ocr/out/koten-power> — mọi ô mới của bảng OCR đợt 3B có nguyên văn (bỏ khoảng trắng, không phân biệt hoa thường)
// trong chữ OCR của ≥ 2 lượt (A / B / D) của đúng tệp; in số ô + mọi ô thiếu.
import fs from "node:fs";
import path from "node:path";
const [, , wt, ocr] = process.argv;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers/cn/koten-power.json"), "utf8"));
const shaOf = new Map();
for (const s of fs.readdirSync(ocr)) shaOf.set(JSON.parse(fs.readFileSync(path.join(ocr, s, "meta.json"), "utf8")).url, s);
const norm = (x) => String(x).replace(/\s+/g, "").toLowerCase();
let n = 0, miss = [];
for (const t of S.specTables.filter((t) => t.n >= 4003 && t.n < 5000)) {
  const url = S.sources.find((s) => s.n === t.n).url, sha = shaOf.get(url);
  if (!sha || !/Cylinders/.test(t.header[0])) continue;
  const texts = ["A", "B", "D"].map((p) => fs.readdirSync(path.join(ocr, sha)).filter((f) => f.endsWith(`.${p}.txt`)).map((f) => norm(fs.readFileSync(path.join(ocr, sha, f), "utf8"))).join("\n"));
  const H = t.header[0].replace(/^\|\s*|\s*\|\s*$/g, "").split("|").map((x) => x.trim());
  const newCols = t.n >= 4016 ? H.map((_, i) => i) : H.map((h, i) => (/Cylinders|Displacement|Governor/.test(h) ? i : -1)).filter((i) => i >= 0);
  for (const r of t.rows) {
    const c = r.replace(/^\|\s*|\s*\|\s*$/g, "").split("|").map((x) => x.trim());
    for (const i of newCols) {
      if (!c[i]) continue;
      n++;
      const hits = texts.filter((x) => x.includes(norm(c[i]))).length;
      if (hits < 2) miss.push(`n${t.n} ${c[0]} ${H[i]}=${c[i]} (${hits} lượt)`);
    }
  }
}
console.log(`${n} ô so, ${miss.length} thiếu`);
for (const m of miss) console.log("  " + m);
