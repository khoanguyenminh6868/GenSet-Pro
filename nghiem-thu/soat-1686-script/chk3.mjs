// In ra, cho mỗi dòng mới, phần chữ OCR sau 4 số công suất ở từng lượt (để mắt soát 6/8/B, 0/O, 1/I/l, dấu chấm)
import fs from "node:fs";
const S = process.argv[2];
const after = JSON.parse(fs.readFileSync(`${S}/after.json`, "utf8"));
const nodot = (s) => String(s).toLowerCase().replace(/[.\s]/g, "");
for (const t of after.specTables.filter((x) => x.n >= 4016 && x.n <= 4023)) {
  const md = fs.readFileSync(`${S}/src/${t.n}.md`, "utf8");
  const secs = md.split(/^--- Chữ OCR lượt /m).slice(1).map((b) => ({ id: b.match(/^(\w) trang (\d+)/).slice(1, 3).join(""), lines: b.split("\n").slice(1) }));
  for (const row of t.rows) {
    const c = row.split("|").slice(1, -1).map((x) => x.trim());
    const [g, pk, pv, sk, sv, eng, cyl, disp, gov] = c;
    console.log(`\n### n${t.n} ${row}`);
    for (const s of secs) {
      for (let li = 0; li < s.lines.length; li++) {
        const ln = s.lines[li];
        const toks = ln.split(/[\s|]+/).filter(Boolean);
        for (let i = 0; i + 3 < toks.length; i++) {
          if (nodot(toks[i]) === nodot(pk) && nodot(toks[i + 1]) === nodot(pv) && nodot(toks[i + 3].replace(/[\]}]/g, "")) === nodot(sv)) {
            console.log(`  ${s.id}: ${ln.trim().replace(/\s+/g, " ").slice(0, 150)}`);
            break;
          }
        }
      }
    }
  }
}
