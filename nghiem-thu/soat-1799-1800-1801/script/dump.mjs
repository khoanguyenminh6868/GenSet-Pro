// usage: node dump.mjs <worktree> <out.jsonl>  — mọi bản ghi fromSupplier của mọi NCC (tự viết, phiên soát)
import fs from "node:fs";
import path from "node:path";
const [dir, out] = process.argv.slice(2);
const win = {};
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) {
  const p = path.join(dir, "web", f);
  if (fs.existsSync(p)) new Function("window", "module", fs.readFileSync(p, "utf8"))(win, undefined);
}
const C = win.GenbidCatalog;
const cn = path.join(dir, "suppliers", "cn");
const lines = [];
for (const f of fs.readdirSync(cn).filter((x) => x.endsWith(".json")).sort()) {
  const S = JSON.parse(fs.readFileSync(path.join(cn, f), "utf8"));
  let recs;
  try { recs = C.fromSupplier(S); } catch (e) { lines.push(JSON.stringify({ ncc: f, error: String(e) })); continue; }
  for (const r of recs) lines.push(JSON.stringify({ ncc: f.replace(/\.json$/, ""), ...r }));
}
fs.writeFileSync(out, lines.join("\n") + "\n");
console.log(dir, lines.length);
