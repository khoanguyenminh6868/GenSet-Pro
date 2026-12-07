// So từng dòng con Bảo vệ / Cảnh báo (ctlOf của web/spec-std.js) giữa hai repo trên CÙNG doc bản chuẩn (ctlall.json).
//   node showdiff.mjs <repo gốc> <repo nhánh> <ctlall.json> <out.tsv>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [a, b, ctlFile, out] = process.argv.slice(2);
const load = async (repo) => { delete globalThis.GenbidSpecStd; await import(pathToFileURL(path.join(repo, "web", "spec-std.js")).href + "?r=" + encodeURIComponent(repo)); return globalThis.GenbidSpecStd; };
const SA = await load(a), SB = await load(b);
const docs = JSON.parse(fs.readFileSync(ctlFile, "utf8"));
const lines = (S, f) => { const c = S.ctlOf(f); if (!c) return []; return c.sections.flatMap((s) => s.rows).filter((r) => ["protections", "alarms", "emergency_stop"].includes(r.key))
  .flatMap((r) => r.values.map((v) => `${r.label}|${v.subVi || ""}|${v.text}|src=${(v.src || []).join(" ; ")}`)); };
const rows = [["model", "ben", "dong"].join("\t")];
let models = 0, gone = 0, added = 0;
for (const d of docs) {
  const x = lines(SA, d.fields), y = lines(SB, d.fields);
  const sx = new Set(x), sy = new Set(y);
  const g = x.filter((l) => !sy.has(l)), n = y.filter((l) => !sx.has(l));
  if (!g.length && !n.length) continue;
  models++; gone += g.length; added += n.length;
  for (const l of g) rows.push([d.key, "main", l].join("\t"));
  for (const l of n) rows.push([d.key, "nhanh", l].join("\t"));
}
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(JSON.stringify({ docs: docs.length, modelsChanged: models, linesOnlyMain: gone, linesOnlyBranch: added }));
