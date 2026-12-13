// node remap.mjs <wt> <id> <HEAD-ref> — sau rmold: số nguồn n2001+ (bảng cũ đã bỏ) còn ở productLines / controllers → n tờ mới cùng URL;
// controllers[].line → dòng "| Control System: | …" của bảng tờ mới (nguyên văn tệp nguồn mới).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const [, , wt, id, ref] = process.argv;
const f = path.join(wt, "suppliers", "cn", `${id}.json`), cn = JSON.parse(fs.readFileSync(f, "utf8"));
const head = JSON.parse(execFileSync("git", ["-C", wt, "show", `${ref}:suppliers/cn/${id}.json`]).toString());
const byUrl = new Map(cn.sources.filter((s) => s.n >= 1001 && s.n <= 1999).map((s) => [s.url, s.n]));
const map = new Map(head.sources.filter((s) => s.n >= 2001 && s.n <= 2999 && byUrl.has(s.url)).map((s) => [s.n, byUrl.get(s.url)]));
const fix = (x) => { if (Array.isArray(x)) return x.map(fix); if (x && typeof x === "object") { for (const k of Object.keys(x)) x[k] = k === "src" && Array.isArray(x[k]) ? x[k].map((n) => map.get(n) ?? n) : fix(x[k]); } return x; };
for (const k of Object.keys(cn)) if (!["specTables", "sources"].includes(k)) cn[k] = fix(cn[k]);
for (const c of cn.controllers || []) {
  const n = (c.src || [])[0], t = cn.specTables.find((x) => x.n === n);
  const l = t && t.rows.find((r) => /^\| Control System: \|/.test(r) && r.includes(c.text));
  if (l) c.line = l;
}
fs.writeFileSync(f, JSON.stringify(cn, null, 2) + "\n");
console.log(`${id}: đổi số nguồn ${[...map].map(([a, b]) => `${a}→${b}`).join(", ")}`);
