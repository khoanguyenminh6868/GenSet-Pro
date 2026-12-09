// check + rankConfigs, main ↔ bản gộp, CÙNG đối số hai phía. node chk2.mjs <main> <gộp> <cm.json> <on|off> <out.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [ra, rb, cmFile, mode, outFile] = process.argv.slice(2);
if (mode === "on") process.env.GENBID_COMPOSED = "1"; else delete process.env.GENBID_COMPOSED;
const load = async (repo) => ({ M: await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href), sup: fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8"))) });
const A = await load(ra), B = await load(rb);
const name = (c) => `${c.engine?.model || ""}|${c.alternator?.model || ""}|${c.controller?.model || ""}`;
let same = 0; const out = [];
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
  runs.forEach((r0, i) => {
    const hsmtText = [...(r0.requirements || []).map((q) => q.quote), ...(r0.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const one = ({ M, sup }) => { const res = JSON.parse(JSON.stringify(r0)); const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null }); M.rankConfigs(o.result); return o; };
    const a = one(A), b = one(B);
    const x = JSON.stringify([a.result, a.problems]), y = JSON.stringify([b.result, b.problems]);
    if (x === y) { same++; return; }
    const r = { key: `${d.id}#${i}`, orderSame: JSON.stringify(a.result.configs.map(name)) === JSON.stringify(b.result.configs.map(name)),
      notesA: a.result.notes, notesB: b.result.notes, probSame: JSON.stringify(a.problems) === JSON.stringify(b.problems),
      cfgDiff: a.result.configs.map((c, j) => JSON.stringify(c) === JSON.stringify(b.result.configs[j]) ? null : j).filter((j) => j !== null),
      restSame: JSON.stringify({ ...a.result, notes: 0 }) === JSON.stringify({ ...b.result, notes: 0 }),
      internet: b.result.configs.map((c, j) => (["engine", "alternator", "genset", "controller"].some((p) => c[p]?.src?.kind === "internet") ? `#${j + 1} ${name(c)}` : null)).filter(Boolean) };
    out.push(r);
  });
}
console.log(`${mode}: giống ${same}, khác ${out.length}`); for (const r of out) console.log(JSON.stringify(r));
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
