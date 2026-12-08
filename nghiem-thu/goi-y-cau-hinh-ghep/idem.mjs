// Lũy đẳng: check+rank cờ bật hai lần, in chỗ khác. node idem.mjs <repo> <cm.json> <key> [on|off]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, cmFile, key, mode = "on"] = process.argv.slice(2);
const M = await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href);
const sup = fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8")));
if (mode === "on") process.env.GENBID_COMPOSED = "1";
const d = JSON.parse(fs.readFileSync(cmFile, "utf8")).find((x) => x.id === key);
const r0 = d.data.result.sizes ? d.data.result.sizes.find((s) => s.result).result : d.data.result;
const hsmtText = [...(r0.requirements || []).map((q) => q.quote), ...(r0.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
const one = (src) => { const res = JSON.parse(JSON.stringify(src)); const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null }); M.rankConfigs(o.result); return o; };
const a = one(r0), b = one(a.result);
const walk = (x, y, p) => { if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === "object" && typeof y === "object") { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], `${p}.${k}`); return; } console.log(p, "\n  1:", JSON.stringify(x)?.slice(0, 300), "\n  2:", JSON.stringify(y)?.slice(0, 300)); };
walk(a.result, b.result, "result"); walk(a.problems, b.problems, "problems");
