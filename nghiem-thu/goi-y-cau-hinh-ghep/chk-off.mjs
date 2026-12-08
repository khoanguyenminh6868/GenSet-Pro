// check + rankConfigs cờ tắt, gốc ↔ nhánh, so result + problems từng byte. node chk-off.mjs <gốc> <nhánh> <cm.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [ra, rb, cmFile] = process.argv.slice(2);
const load = async (repo) => ({ M: await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href), sup: fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8"))) });
const A = await load(ra), B = await load(rb);
let same = 0, diff = [];
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
  runs.forEach((r0, i) => {
    const hsmtText = [...(r0.requirements || []).map((q) => q.quote), ...(r0.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const one = ({ M, sup }, composed) => { const res = JSON.parse(JSON.stringify(r0)); const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, ...(composed ? { composed: null } : {}) }); M.rankConfigs(o.result); return JSON.stringify([o.result, o.problems]); };
    const x = one(A), y = one(B, true);
    if (x === y) same++; else diff.push(`${d.id}#${i}`);
  });
}
console.log(`giống ${same}, khác ${diff.length}: ${diff.join(", ")}`);
