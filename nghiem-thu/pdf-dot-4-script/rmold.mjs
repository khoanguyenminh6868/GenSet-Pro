// node rmold.mjs <wt> <id> — bỏ bảng + nguồn + tệp nguồn n2001–2999 có URL trùng URL của bảng tờ mới (n1001–1999) trong cn/<id>.json
import fs from "node:fs";
import path from "node:path";
const [, , wt, id] = process.argv;
const f = path.join(wt, "suppliers", "cn", `${id}.json`), cn = JSON.parse(fs.readFileSync(f, "utf8"));
const sheetUrls = new Set(cn.sources.filter((s) => s.n >= 1001 && s.n <= 1999).map((s) => s.url));
const gone = new Set(cn.sources.filter((s) => s.n >= 2001 && s.n <= 2999 && sheetUrls.has(s.url)).map((s) => s.n));
cn.specTables = cn.specTables.filter((t) => !gone.has(t.n));
cn.sources = cn.sources.filter((s) => !gone.has(s.n));
for (const n of gone) fs.rmSync(path.join(wt, "suppliers", "sources", id, `${n}.md`), { force: true });
fs.writeFileSync(f, JSON.stringify(cn, null, 2) + "\n");
console.log(`${id}: bỏ ${gone.size} bảng / nguồn n2001+ cùng URL: ${[...gone].sort((a, b) => a - b).join(", ")}`);
