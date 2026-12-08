// Lũy đẳng: check + rankConfigs hai lần (lần 2 trên kết quả lần 1), MỌI cỡ của gói, một tiến trình mỗi gói.
// node idem2.mjs <repo> <cm.json> <key> <on|off>  → một dòng JSON: { key, run, paths (số đường khác trong result), probs (số problem khác), first }
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, cmFile, key, mode] = process.argv.slice(2);
if (mode === "on") process.env.GENBID_COMPOSED = "1"; else delete process.env.GENBID_COMPOSED;
const M = await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href);
const sup = fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8")));
const d = JSON.parse(fs.readFileSync(cmFile, "utf8")).find((x) => x.id === key);
const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
runs.forEach((r0, i) => {
  const hsmtText = [...(r0.requirements || []).map((q) => q.quote), ...(r0.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
  const one = (src) => { const res = JSON.parse(JSON.stringify(src)); const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null }); M.rankConfigs(o.result); return o; };
  const a = one(r0), b = one(a.result);
  const paths = [];
  const walk = (x, y, p) => { if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === "object" && typeof y === "object") { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], `${p}.${k}`); return; } paths.push(`${p}: ${JSON.stringify(x)?.slice(0, 160)} → ${JSON.stringify(y)?.slice(0, 160)}`); };
  walk(a.result, b.result, "result");
  const pd = a.problems.filter((x) => !b.problems.includes(x)).length + b.problems.filter((x) => !a.problems.includes(x)).length;
  console.log(JSON.stringify({ key, run: i, n: [a.result.configs.length, b.result.configs.length], paths: paths.length, probs: pd, first: paths.slice(0, 6) }));
});
