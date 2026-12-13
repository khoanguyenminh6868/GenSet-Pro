// node quote.mjs <wt> <id> <regex> — thêm vào quote của nguồn tờ (n1001–1999) dòng rows đầu tiên khớp <regex> (nguyên văn)
import fs from "node:fs";
import path from "node:path";
const [, , wt, id, re] = process.argv;
const f = path.join(wt, "suppliers", "cn", `${id}.json`), cn = JSON.parse(fs.readFileSync(f, "utf8"));
let k = 0;
for (const s of cn.sources.filter((x) => x.n >= 1001 && x.n <= 1999)) {
  const t = cn.specTables.find((x) => x.n === s.n), l = t && t.rows.find((r) => new RegExp(re).test(r));
  if (l && !s.quote.includes(l)) { s.quote.push(l); k++; }
}
fs.writeFileSync(f, JSON.stringify(cn, null, 2) + "\n");
console.log(`${id}: thêm ${k} câu trích`);
