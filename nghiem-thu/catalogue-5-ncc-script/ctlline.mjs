// node ctlline.mjs <wt> <id> — controllers[] whose src is a catalog n ≥ 5001: `line` = the first row of that n's tables naming the model
import fs from "node:fs"; import path from "node:path";
const [, , wt, id] = process.argv;
const f = path.join(wt, "suppliers", "cn", `${id}.json`);
const S = JSON.parse(fs.readFileSync(f, "utf8"));
for (const c of S.controllers || []) {
  const n = (c.src || []).find((x) => x >= 5001);
  if (!n) continue;
  const row = S.specTables.filter((t) => t.n === n).flatMap((t) => t.rows).find((r) => r.split("|").map((x) => x.trim()).includes(c.model));
  if (!row) throw new Error(`${c.model}: không có dòng ở n${n}`);
  console.log(`${c.model}: ${c.line.slice(0, 50)}… → ${row}`);
  c.line = row;
}
fs.writeFileSync(f, JSON.stringify(S, null, 2) + "\n");
