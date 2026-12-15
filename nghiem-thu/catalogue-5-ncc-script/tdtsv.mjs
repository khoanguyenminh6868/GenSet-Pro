// node tdtsv.mjs <tdlog.json> <wtMain> <wt> — TSV rows (no header) for tide: dropped rows, old tables replaced, new rows
import fs from "node:fs"; import path from "node:path";
const [, , logF, wtMain, wt] = process.argv;
const out = [];
for (const f of JSON.parse(fs.readFileSync(logF, "utf8"))) for (const d of f.dropped) out.push(["bo-dong-catalog", "tide-power", f.file, d.line, d.why].join("\t"));
const M = JSON.parse(fs.readFileSync(path.join(wtMain, "suppliers", "cn", "tide-power.json"), "utf8"));
for (const t of M.specTables.filter((x) => x.n === 2001 || x.n === 2002)) out.push(["bang-cu-thay", "tide-power", `n${t.n}`, t.title, `${t.rows.length} dòng chữ -layout; cả bảng n${t.n} cho 1 bản ghi, có bản mới chứa trọn`].join("\t"));
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", "tide-power.json"), "utf8"));
for (const t of S.specTables.filter((x) => x.n >= 5001)) for (const r of t.rows) out.push(["dong-moi", "tide-power", `n${t.n}`, r, t.title].join("\t"));
console.log(out.join("\n"));
