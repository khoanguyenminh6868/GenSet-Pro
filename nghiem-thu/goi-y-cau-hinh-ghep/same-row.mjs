// Cấu hình ghép nào có đầu phát nằm trên MỘT dòng bất kỳ (mọi NCC, kể cả dòng bị loại) của chính động cơ? node same-row.mjs <repo> <ghep.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, file] = process.argv.slice(2);
const CAT = (await import(pathToFileURL(path.join(path.resolve(repo), "web", "catalog.js")).href)).default || globalThis.GenbidCatalog;
const d = path.join(repo, "suppliers", "cn");
const sup = fs.readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(d, f), "utf8"))).filter((s) => s.status !== "incomplete");
const C = CAT.build ? CAT : globalThis.GenbidCatalog, built = C.build(sup), sq = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
let n = 0, hit = [];
for (const x of JSON.parse(fs.readFileSync(file, "utf8"))) for (const c of x.configs || []) {
  n++;
  const em = c.engine.replace(/ \(.*$/, ""), am = c.alternator.replace(/ \[.*$/, "");
  const e = (built.engines || []).find((y) => y.key === C.keyOf(em));
  const rows = (e?.uses || []).filter((u) => sq([u.line, u.other, ...(u.lines?.rows || [])].join(" ")).includes(sq(am)));
  if (rows.length) hit.push(`${x.key} ${x.size} ${c.id} ${em} + ${am}: ${rows.slice(0, 2).map((u) => `${u.supplierId}[${u.n}]`).join(", ")}`);
}
console.log(`${n} cấu hình, ${hit.length} có đầu phát trên một dòng của chính động cơ`); for (const h of hit) console.log(" ", h);
