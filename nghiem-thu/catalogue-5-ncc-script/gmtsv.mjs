// node gmtsv.mjs <gmlog.json> <oldcov.json> <wtMain> <wt> > tsv — report rows: dropped catalog rows, old tables replaced / kept, new rows
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , logF, covF, wtMain, wt] = process.argv;
const log = JSON.parse(fs.readFileSync(logF, "utf8")), cov = JSON.parse(fs.readFileSync(covF, "utf8"));
const out = [["loai", "ncc", "tep / n", "dong / model", "ly do / ghi chu"].join("\t")];
for (const f of log) for (const d of f.dropped) out.push(["bo-dong-catalog", "genmac", f.file, d.line.replace(/\t/g, " "), d.why].join("\t"));
const M = JSON.parse(fs.readFileSync(path.join(wtMain, "suppliers", "cn", "genmac.json"), "utf8"));
for (const n of cov.covered) { const t = M.specTables.find((x) => x.n === n); out.push(["bang-cu-thay", "genmac", `n${n}`, t.title, "mọi bản ghi cũ có bản mới cùng tổ máy + động cơ + tần số, số cũ giống"].join("\t")); }
for (const n of [...cov.partial, ...(cov.keptNorec || cov.norec || [])]) { const t = M.specTables.find((x) => x.n === n); out.push(["bang-cu-giu", "genmac", `n${n}`, t.title, cov.partial.includes(n) ? "bộ đọc mới bỏ dòng của máy này" : "bảng cũ không ra bản ghi; giữ để productLines còn nguồn"].join("\t")); }
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", "genmac.json"), "utf8"));
for (const t of S.specTables.filter((x) => x.n >= 5001)) for (const r of t.rows) out.push(["dong-moi", "genmac", `n${t.n}`, r, t.title].join("\t"));
console.log(out.join("\n"));
